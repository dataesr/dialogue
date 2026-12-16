import { Router } from "express"
import { MongoServerError, ObjectId } from "mongodb"

import type { InvitationCode } from "../../../../../commons/types/vintage.ts"
import { auditedCollection as audit } from "../../../../../services/auditedCollection.ts"
import { db } from "../../../../../services/mongo.ts"
import { generateInvitationCodes } from "./utils/invitation-code.ts"
import { getContext } from "../../../../../services/auditContext.ts"

const router = Router()
const collection = "vintages"
const prefix = `/admin/campaigns/:campaignId/${collection}`
const strictAuditedCollection = audit(collection, { throwErrors: true })

const codeExists = async (value: string) => Boolean(await db.collection(collection).findOne({ "codes.value": value }, { projection: { _id: 1 } }))

router.route(`${prefix}/:vintageId/codes`).get(async (req, res) => {
  const _id = new ObjectId(req.params.vintageId)
  const campaignId = new ObjectId(req.params.campaignId)
  const vintage = await db.collection(collection).findOne({ _id, campaignId }, { projection: { codes: 1 } })
  if (!vintage) return res.status(404).json({ message: "Vintage not found" })
  res.json(vintage.codes ?? [])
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

router.route(`${prefix}/:vintageId/codes/:code`).patch(async (req, res) => {
  const _id = new ObjectId(req.params.vintageId)
  const campaignId = new ObjectId(req.params.campaignId)
  const { userId } = getContext()
  if (!userId) return res.status(401).json({ message: "Authentication required" })

  const body: unknown = req.body ?? {}
  if (body === null || typeof body !== "object" || Array.isArray(body)) return res.status(400).json({ message: "Expected a JSON object" })
  const action = "action" in body ? body.action : undefined
  if (action !== undefined && action !== "revoke") return res.status(400).json({ message: "Invalid action" })

  if (action === "revoke") {
    // revocation d'un code. Cas particulier du patch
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

  const filter = { _id, campaignId, codes: { $elemMatch: { value: req.params.code } } }
  const vintage = await db.collection(collection).findOne(filter, { projection: { _id: 1 } })
  if (!vintage) return res.status(404).json({ message: "Invitation code not found" })
  const newValue = changes["codes.$.value"]
  if (typeof newValue === "string" && newValue !== req.params.code && (await codeExists(newValue))) {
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
