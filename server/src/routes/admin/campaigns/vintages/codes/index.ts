import { Router } from "express"
import { MongoServerError, ObjectId } from "mongodb"

import type { InvitationCode } from "../../../../../commons/types/vintages.ts"
import { getContext } from "../../../../../services/auditContext.ts"
import { auditedCollection as audit } from "../../../../../services/auditedCollection.ts"
import { db } from "../../../../../services/mongo.ts"
import { generateInvitationCodes } from "./utils/invitation-code.ts"

const router = Router()
const collection = "vintages"
const prefix = `/admin/campaigns/:campaignId/${collection}/:vintageId/codes`
const strictAuditedCollection = audit(collection, { throwErrors: true })
const auditedAuthorisations = audit("authorisations", { throwErrors: true })

const codeExists = async (value: string) => Boolean(await db.collection(collection).findOne({ "codes.value": value }, { projection: { _id: 1 } }))
const DEFAULT_ROLE = "contributor"

router.route("/admin/invitation-codes/authorisations")
  .post(async (req, res) => {
    // userId et domaine de son email (vient du SSO)
    const { userDomain, userId } = getContext()
    if (!userDomain) return res.status(401).json({ message: "Domaine manquant ou invalide" })

    // Recherche du millésime et du type d'espace en fonction du code d'invitation
    const code: unknown = req.body?.code
    if (typeof code !== "string" || !code.trim()) return res.status(400).json({ message: "Code d'invitation manquant" })
    const codeFilter = { closedAt: null, value: code.trim() } // recherche du code non clos (révoqué)
    const vintage = await db.collection(collection).findOne(
      {
        codes: {
          $elemMatch: codeFilter,
        },
      },
      {
        projection: {
          codes: { $elemMatch: codeFilter },
        },
      },
    )
    if (!vintage) return res.status(404).json({ message: "Code non trouvé ou révoqué" })
    // sinon
    const spaceType: InvitationCode["spaceType"] | undefined = vintage.codes?.[0]?.spaceType
    if (!spaceType) return res.status(500) // TODO: exception ?

    // TODO : vérifier dans paysage que le domaine n'appartient pas à un président (ou autres)
    const isPresident = false

    // Un domaine peut figurer dans le tableau de plusieurs structures : leurs identifiants Paysage sont ceux enregistrés dans spaces.structureId.
    const structures = await db
      .collection("structures")
      .find({ domains: userDomain }, { projection: { paysageId: 1 } })
      .toArray()
    const structureIds = structures.map((structure) => structure.paysageId)
    if (structureIds.length === 0) return res.status(403).json({ message: "Pas de structure trouvée pour ce domaine" })

    // Chercher uniquement les espaces de ce millésime et du type associé au code.
    const spaces = await db
      .collection("spaces")
      .find(
        {
          vintageId: vintage._id,
          structureId: { $in: structureIds },
          type: spaceType,
        },
        {
          projection: { _id: 1 },
        },
      )
      .limit(2)
      .toArray()
    if (spaces.length === 0) return res.status(404).json({ message: "Space not found" })
    if (spaces.length > 1) return res.status(409).json({ message: "Multiple spaces founded - This should not be impossible" }) // 409 == conflict

    // test d'une éventuelle autorisation existante ; sinon ajout de l'enregistrement
    const filter = { userId: new ObjectId(userId), spaceId: spaces[0]._id }
    if (await db.collection("authorisations").findOne(filter)) {
      return res.status(200).json({ message: "Authorisation already exists" })
    }
    try {
      const role = isPresident ? "validator" : DEFAULT_ROLE
      await auditedAuthorisations.insertOne({ ...filter, role })
    } catch (error) {
      throw error
    }
    return res.status(201).json({ message: "Authorisation created" })
  })

router.route("/admin/invitation-codes/authorisations/:authorisationId")
  .patch(async (req, res) => {
    // TODO check that the connected user has enough rights to do that
    const { authorisationId } = req.params
    const _id = new ObjectId(authorisationId)
    const { role } = req.body
    await auditedAuthorisations.updateOne({ _id }, { $set: { role } })
    return res.status(200).json({ message: "Authorisation modified" })
  })

// /admin/campaigns/:campaignId/vintages/:vintageId/codes
router.route(`${prefix}`).get(async (req, res) => {
  const _id = new ObjectId(req.params.vintageId)
  const campaignId = new ObjectId(req.params.campaignId)
  const vintage = await db.collection(collection).findOne({ _id, campaignId }, { projection: { codes: 1 } })
  if (!vintage) return res.status(404).json({ message: "Vintage not found" })
  res.json(vintage.codes ?? [])
})

router.route(`${prefix}/:codeId`).patch(async (req, res) => {
  const { userId } = getContext()
  if (!userId) return res.status(401).json({ message: "Authentication required" })

  const { campaignId: campaign, codeId, vintageId } = req.params
  const _id = new ObjectId(vintageId)
  const campaignId = new ObjectId(campaign)
  const body: unknown = req.body ?? {}
  if (body === null || typeof body !== "object" || Array.isArray(body)) return res.status(400).json({ message: "Expected a JSON object" })
  const action = "action" in body ? body.action : undefined
  if (action !== undefined && action !== "revoke") return res.status(400).json({ message: "Invalid action" })

  if (action === "revoke") {
    // revocation d'un code. Cas particulier du patch
    // Recherche du code actuel pour récupérer le type d'espace
    const vintage = await db.collection(collection).findOne({ _id, campaignId }, { projection: { codes: 1 } })
    if (!vintage) return res.status(404).json({ message: "Vintage not found" })
    const codeToRevoke = vintage.codes?.find((c: InvitationCode) => c.value === codeId && !c.closedAt)
    if (!codeToRevoke) return res.status(404).json({ message: "Open invitation code not found" })

    // Génération du nouveau code pour le même type d'espace
    let newCode: string | undefined
    while (true) {
      const generatedCodes = await generateInvitationCodes(codeExists)
      newCode = generatedCodes.find((c) => c.spaceType === codeToRevoke.spaceType)?.value
      if (newCode) break
    }

    // Fermeture de l'ancien code (on garde l'historique)
    const closeResponse = await strictAuditedCollection.updateOne({ _id, campaignId, codes: { $elemMatch: { closedAt: null, value: codeId } } }, { $set: { "codes.$.closedAt": new Date(), "codes.$.closedBy": userId } })

    if (!closeResponse) return res.status(404).json({ message: "Failed to close invitation code" })

    // Ajout du nouveau code
    const pushResponse = await strictAuditedCollection.updateOne(
      { _id, campaignId },
      {
        $push: {
          codes: {
            closedAt: null,
            closedBy: null,
            spaceType: codeToRevoke.spaceType,
            value: newCode,
          },
        } as any,
      },
    )

    if (!pushResponse) return res.status(404).json({ message: "Failed to add new invitation code" })
    return res.status(200).json({ message: "Invitation code revoked and new code generated" })
  }

  // cas générique, pas d'action === revoke
  const fields = Object.entries(body)
  if (fields.length === 0) return res.status(400).json({ message: "No invitation code fields provided" })
  const changes: Record<string, string | Date | null> = {}
  for (const [field, value] of fields) {
    if (field === "value") {
      if (typeof value !== "string" || !value.trim()) return res.status(400).json({ message: "Invalid invitation code value" })
      changes["codes.$.value"] = value
    } else if (field === "spaceType") {
      if (value !== "respondent" && value !== "supervisor1" && value !== "supervisor2") return res.status(400).json({ message: "Invalid space type" })
      changes["codes.$.spaceType"] = value
    } else if (field === "closedAt") {
      if (value !== null && (typeof value !== "string" || !value.trim() || Number.isNaN(Date.parse(value)))) return res.status(400).json({ message: "Invalid closing date" })
      changes["codes.$.closedAt"] = value === null ? null : new Date(value)
    } else if (field === "closedBy") {
      if (value !== null && (typeof value !== "string" || !value.trim())) return res.status(400).json({ message: "Invalid closing user" })
      changes["codes.$.closedBy"] = value
    } else {
      return res.status(400).json({ message: `Unknown invitation code field: ${field}` })
    }
  }

  const filter = { _id, campaignId, codes: { $elemMatch: { value: codeId } } }
  const vintage = await db.collection(collection).findOne(filter, { projection: { _id: 1 } })
  if (!vintage) return res.status(404).json({ message: "Invitation code not found" })
  const newValue = changes["codes.$.value"]
  if (typeof newValue === "string" && newValue !== codeId && (await codeExists(newValue))) {
    return res.status(409).json({ message: "Invitation code already exists" })
  }
  try {
    const response = await strictAuditedCollection.updateOne(filter, { $set: changes })
    if (!response) return res.status(404).json({ message: "Invitation code not found" })
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000 && error.keyPattern?.["codes.value"]) {
      return res.status(409).json({ message: "Invitation code already exists" })
    }
    throw error
  }
  return res.status(200).json({ message: "Invitation code modified" })
})

export default router
