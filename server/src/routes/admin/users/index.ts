import { Router } from "express"

import { db } from "../../../services/mongo.ts"

const router = Router()
const collection = "users"
const prefix = `/admin/${collection}`

// /admin/users
router
  .route(prefix)
  .get(async (req, res) => {
    const { email } = req.query ?? {}
    const filters = email ? { email } : {}
    const response = await db.collection(collection).find(filters).toArray()
    res.json(response)
  })

export default router
