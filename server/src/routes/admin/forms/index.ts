import { Router } from "express"

import type { FormNew } from "../../../commons/types/forms.ts"
import { getContext } from "../../../services/auditContext.ts"
import { auditedCollection as audit } from "../../../services/auditedCollection.ts"
import { db } from "../../../services/mongo.ts"

const router = Router()
const collection = "forms"
const prefix = `/admin/${collection}`
const auditedCollection = audit(collection, { throwErrors: true })

// /admin/forms
router.route(prefix)
  .get(async (_req, res) => {
    const response = await db.collection(collection).find().toArray()
    res.json(response)
  })
  .post(async (req, res) => {
    const { userId } = getContext()
    const { description, form, name, tags } = req.body ?? {}
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 255) {
      return res.status(400).json({ message: "Le nom doit contenir entre 2 et 255 caractères." })
    }
    if (typeof description !== "string" || !Array.isArray(tags) || !tags.every((tag) => typeof tag === "string" && tag.trim().length > 0) || !Object.hasOwn(req.body, "form")) {
      return res.status(400).json({ message: "Description, tags ou contenu du formulaire invalide." })
    }

    const newForm: FormNew = { description, form, name: name.trim(), tags: tags.map((tag: string) => tag.trim()) }
    const response = await auditedCollection.insertOne({ ...newForm, addedAt: new Date(), addedBy: userId })
    if (!response) throw new Error("Échec de la création du formulaire.")
    res.status(201).json({ message: `Formulaire ${newForm.name} ajouté.`, id: response.insertedId })
  })

export default router
