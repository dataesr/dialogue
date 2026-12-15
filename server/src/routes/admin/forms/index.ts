import { Router } from "express"

import type { FormNew } from "../../../commons/types/forms.ts"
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
    const { name, description, tags, form } = req.body ?? {}
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 255) {
      return res.status(400).json({ message: "Le nom doit contenir entre 2 et 255 caractères." })
    }
    if (typeof description !== "string" || !Array.isArray(tags) || !tags.every((tag) => typeof tag === "string" && tag.trim().length > 0) || !Object.hasOwn(req.body, "form")) {
      return res.status(400).json({ message: "Description, tags ou contenu du formulaire invalide." })
    }
    const auth = "auth" in req ? req.auth : undefined
    if (!auth || typeof auth !== "object" || !("id" in auth) || typeof auth.id !== "string" || !auth.id) {
      return res.status(401).json({ message: "Utilisateur non identifié." })
    }

    const newForm: FormNew = { name: name.trim(), description, tags: tags.map((tag: string) => tag.trim()), form }
    const response = await auditedCollection.insertOne({ ...newForm, addedAt: new Date(), addedBy: auth.id })
    if (!response) throw new Error("Échec de la création du formulaire.")
    res.status(201).json({ message: `Formulaire ${newForm.name} ajouté.`, id: response.insertedId })
  })

export default router
