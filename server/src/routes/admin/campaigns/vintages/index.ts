import { Router } from "express"
import { MongoServerError, ObjectId } from "mongodb"

import type { InvitationCode, Vintage, VintageForm, VintageNew } from "../../../../commons/types/vintages.ts"
import { auditedCollection as audit } from "../../../../services/auditedCollection.ts"
import { db } from "../../../../services/mongo.ts"
import { generateInvitationCodes } from "../../../../utils/invitation-code.ts"
import stagesRoutes from "./spaces/index.ts"

const router = Router()
const collection = "vintages"
const prefix = `/admin/campaigns/:campaignId/${collection}`
const auditedCollection = audit(collection)
const strictAuditedCollection = audit(collection, { throwErrors: true })
const spacesCollection = "spaces"
const spacesAuditedCollection = audit(spacesCollection)

// Creation d'un index pour gérer d'éventuel code identiques à la création
await db.collection(collection).createIndex({ "codes.value": 1 }, { unique: true, partialFilterExpression: { "codes.value": { $type: "string" } } })
const codeExists = async (value: string) => Boolean(await db.collection(collection).findOne({ "codes.value": value }, { projection: { _id: 1 } }))
const isDuplicateCode = (error: unknown) => error instanceof MongoServerError && error.code === 11000 && Boolean(error.keyPattern?.["codes.value"]) // se bas esur l'index créé au dessus (grace à "unique")

// /admin/campaigns/:campaignId/vintages
router
  .route(prefix)
  .get(async (req, res) => {
    const campaignId = new ObjectId(req.params.campaignId)
    let filters = { campaignId }
    if (req?.user?.role !== "admin") {
      const structures = await db.collection("structures").find({ domains:req?.user?.domains }).toArray()
      const structuresIds = structures.map((structure) => structure.paysageId)
      const spaces = await db.collection("spaces").find({ structureId: { $in: structuresIds } }).toArray()
      const vintagesIds = spaces.map((space) => space.vintageId)
      filters = { ...filters, _id: { $in: vintagesIds } }
    }
    const response = await db
      .collection(collection)
      .aggregate([
        { $match: filters },
        {
          $project: {
            modifiedAt: 0,
            modifiedBy: 0,
          },
        },
        {
          $lookup: {
            from: "spaces",
            localField: "_id",
            foreignField: "vintageId",
            as: "spaces",
          },
        },
        {
          $project: {
            _id: 1,
            affiliationType: 1,
            campaignId: 1,
            closesAt: 1,
            description: 1,
            name: 1,
            numberOfSpaces: { $size: "$spaces" },
            opensAt: 1,
            publishedAt: 1,
            shortDescription: 1,
            spaces: 1,
            status: 1,
          },
        },
      ])
      .toArray()
    res.json(response)
  })
  .post(async (req, res) => {
    const campaignId = new ObjectId(req.params.campaignId)
    const skipCodes = req.query.skipCodes === "true"
    const vintage: VintageNew = {
      campaignId,
      name: req.body.name,
      status: req.body.status,
    }
    if (req.body?.closesAt) vintage.closesAt = req.body.closesAt
    if (req.body?.opensAt) vintage.opensAt = req.body.opensAt
    const errors: { name?: string; status?: string } = {}
    if (vintage.name.length < 2 || vintage.name.length > 255) errors.name = "The vintage name should have 2 to 255 characters"
    if (Object.keys(errors).length > 0) return res.status(304).json({ message: Object.values(errors).join("\n") })
    let response
    if (!skipCodes) {
      while (true) {
        vintage.codes = await generateInvitationCodes(codeExists)
        try {
          response = await strictAuditedCollection.insertOne(vintage)
          break
        } catch (error) {
          if (!isDuplicateCode(error)) throw error
        }
      }
    } else {
      response = await strictAuditedCollection.insertOne(vintage)
    }
    res.status(201).json({
      message: `Vintage ${vintage.name} added. id: ${response?.insertedId}`,
    })
  })

router
  .route(`${prefix}/:vintageId`)
  .get(async (req, res) => {
    const _id = new ObjectId(req.params.vintageId)
    const response = await db
      .collection(collection)
      .aggregate([
        { $match: { _id } },
        { $limit: 1 },
        {
          $lookup: {
            from: "campaigns",
            localField: "campaignId",
            foreignField: "_id",
            as: "campaigns",
          },
        },
        {
          $lookup: {
            from: "spaces",
            localField: "_id",
            foreignField: "vintageId",
            as: "spaces",
            pipeline: [
              {
                $lookup: {
                  from: "structures",
                  localField: "structureId",
                  foreignField: "paysageId",
                  as: "structures",
                },
              },
              {
                $project: {
                  _id: 1,
                  closedAt: 1,
                  modifiedAt: 1,
                  modifiedBy: 1,
                  structureId: 1,
                  structure: { $first: "$structures" },
                  supervisors: 1,
                  type: 1,
                  vintageId: 1,
                },
              },
              {
                $lookup: {
                  from: "structures",
                  localField: "supervisors.structureId",
                  foreignField: "_id",
                  as: "supervisorsStructures",
                },
              },
              {
                $project: {
                  _id: 1,
                  closedAt: 1,
                  modifiedAt: 1,
                  modifiedBy: 1,
                  structureId: 1,
                  structure: 1,
                  supervisors: 1,
                  supervisorsStructures: 1,
                  type: 1,
                  vintageId: 1,
                },
              },
            ],
          },
        },
        {
          $lookup: {
            from: "forms",
            localField: "forms.id",
            foreignField: "_id",
            as: "linkedForms",
          },
        },
        {
          $addFields: {
            forms: {
              $sortArray: {
                input: {
                  $map: {
                    input: "$forms",
                    as: "link",
                    in: {
                      $mergeObjects: [{ $first: { $filter: { input: "$linkedForms", cond: { $eq: ["$$this._id", "$$link.id"] } } } }, { order: "$$link.order" }],
                    },
                  },
                },
                sortBy: { order: 1 },
              },
            },
          },
        },
        {
          $project: {
            _id: 1,
            campaign: { $first: "$campaigns" },
            codes: 1,
            closesAt: 1,
            forms: 1,
            modifiedAt: 1,
            modifiedBy: 1,
            name: 1,
            opensAt: 1,
            spaces: 1,
            status: 1,
          },
        },
        {
          $project: {
            _id: 1,
            campaignName: "$campaign.name",
            codes: 1,
            closesAt: 1,
            forms: 1,
            modifiedAt: 1,
            modifiedBy: 1,
            name: 1,
            opensAt: 1,
            spaces: 1,
            status: 1,
          },
        },
      ])
      .toArray()
    if (response.length === 0) return res.status(404).json({ message: `No vintage found with id ${_id}` })
    res.status(200).json(response[0])
  })
  .patch(async (req, res) => {
    const _id = new ObjectId(req.params.vintageId)
    const { _id: _, campaignId, campaignName, codes, spaces, ...vintage }: Vintage = req.body
    const errors: { name?: string; status?: string } = {}
    if (vintage.name.length < 2 || vintage.name.length > 255) errors.name = "The vintage name should have 2 to 255 characters"
    if (Object.keys(errors).length > 0) return res.status(304).json({ message: Object.values(errors).join("\n") })
    const vintageId = new ObjectId(_id)
    const response = await auditedCollection.updateOne({ _id: vintageId }, { $set: { ...vintage } })
    res.status(200).json({
      message: `Vintage ${vintage.name} modified. id: ${response?._id}`,
    })
  })
  .delete(async (req, res) => {
    const _id = new ObjectId(req.params.vintageId)
    const response = await auditedCollection.deleteOne({ _id })
    res.status(200).json({
      message: `Vintage deleted. Number of vintages deleted: ${response?.deletedCount}`,
    })
  })

router.route(`${prefix}/:vintageId/codes/:code/close`).patch(async (req, res) => {
  const _id = new ObjectId(req.params.vintageId)
  const campaignId = new ObjectId(req.params.campaignId)
  const userId = req.user?.id
  if (!userId) return res.status(401).json({ message: "Authentication required" })
  const response = await strictAuditedCollection.updateOne({ _id, campaignId, codes: { $elemMatch: { value: req.params.code, closedAt: null } } }, { $set: { "codes.$.closedAt": new Date(), "codes.$.closedBy": userId } })
  if (!response) return res.status(404).json({ message: "Open invitation code not found" })
  res.status(200).json({ message: "Invitation code closed" })
})

router.route(`${prefix}/:vintageId/codes/:code/revoke`).patch(async (req, res) => {
  const _id = new ObjectId(req.params.vintageId)
  const campaignId = new ObjectId(req.params.campaignId)
  const userId = req.user?.id
  if (!userId) return res.status(401).json({ message: "Authentication required" })

  // Recherche du code actuel pour récupérer le type d'espace
  const vintage = await db.collection(collection).findOne({ _id, campaignId }, { projection: { codes: 1 } })
  if (!vintage) return res.status(404).json({ message: "Vintage not found" })
  const codeToRevoke = vintage.codes?.find((c: InvitationCode) => c.value === req.params.code && !c.closedAt)
  if (!codeToRevoke) return res.status(404).json({ message: "Open invitation code not found" })

  // Génération du nouveau code pour le meme type d'espace
  let newCode: string | undefined
  while (true) {
    const generatedCodes = await generateInvitationCodes(codeExists)
    newCode = generatedCodes.find((c) => c.spaceType === codeToRevoke.spaceType)?.value
    if (newCode) break
  }

  // Fermeture de l'ancien code (on garde l'historique)
  const closeResponse = await strictAuditedCollection.updateOne({ _id, campaignId, codes: { $elemMatch: { value: req.params.code, closedAt: null } } }, { $set: { "codes.$.closedAt": new Date(), "codes.$.closedBy": userId } })

  if (!closeResponse) return res.status(404).json({ message: "Failed to close invitation code" })

  // Ajout du nouveau code
  const pushResponse = await strictAuditedCollection.updateOne(
    { _id, campaignId },
    {
      $push: {
        codes: {
          value: newCode,
          spaceType: codeToRevoke.spaceType,
          closedAt: null,
          closedBy: null,
        },
      } as any,
    },
  )

  if (!pushResponse) return res.status(404).json({ message: "Failed to add new invitation code" })
  res.status(200).json({ message: "Invitation code revoked and new code generated" })
})

const changeStream = db.collection(collection).watch([{ $match: { operationType: "delete" } }])
changeStream.on("change", (next) => {
  if (next.operationType !== "delete") return
  spacesAuditedCollection.deleteMany({ vintageId: next.documentKey._id })
})

router.route(`${prefix}/:vintageId/forms`).patch(async (req, res) => {
  const _id = new ObjectId(req.params.vintageId)
  const { formId } = req.body
  const vintage = await db.collection(collection).findOne({ _id }, { projection: { forms: 1 } })
  if (!vintage) return res.status(404).json({ message: `No vintage found with id ${_id}` })

  const forms: VintageForm[] = vintage.forms ?? []
  const id = new ObjectId(formId)
  if (forms.some((form) => form.id.equals(id))) return res.status(200).json({ message: "Form already linked" })

  const order = forms.length ? Math.max(...forms.map((f) => f.order)) + 1 : 0
  await auditedCollection.updateOne({ _id }, { $set: { forms: [...forms, { id, order }] } })
  res.status(200).json({ message: "Form linked" })
})

router
  .route(`${prefix}/:vintageId/forms/order`)
  .patch(async (req, res) => {
    const _id = new ObjectId(req.params.vintageId)
    const { formIds } = req.body
    const forms: VintageForm[] = formIds.map((formId: string, order: number) => ({ id: new ObjectId(formId), order }))
    await auditedCollection.updateOne({ _id }, { $set: { forms } })
    res.status(200).json({ message: "Forms order saved" })
  })
  .delete(async (req, res) => {
    const _id = new ObjectId(req.params.vintageId)
    const formId = new ObjectId(req.body.formId)
    const vintage = await db.collection(collection).findOne({ _id }, { projection: { forms: 1 } })
    const forms = (vintage?.forms ?? []).filter((form: VintageForm) => !form.id.equals(formId)).map((form: VintageForm, order: number) => ({ ...form, order })) // utile pour ne pas avoir de trous dans les clés order
    await auditedCollection.updateOne({ _id }, { $set: { forms } })
    res.status(200).json({ message: "Form unlinked" })
  })

router.use(stagesRoutes)

export default router
