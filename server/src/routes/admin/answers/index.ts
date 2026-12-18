import { Router } from "express"

import { getContext } from "../../../services/auditContext.ts"
import { auditedCollection as audit } from "../../../services/auditedCollection.ts"
import { db } from "../../../services/mongo.ts"

const router = Router()
const collection = "answers"
const prefix = `/admin/${collection}`
const auditedCollection = audit(collection)

// admin/answers
router
    .route(prefix)
     .get(async (_req, res) => {
        const response = await db.collection(collection).find().toArray()
        res.json(response)
    })
     .post(async (req, res) => {
        const { userId } = getContext()
        const submission = {
          content : req.body,
          userId: userId,
        }
        const response = await auditedCollection.insertOne(submission)
          res.status(201).json({
            message: 'Votre réponse a bien été enregistrée.',
          })
    })

export default router