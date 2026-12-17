import { Router } from "express"

import type { UserNew } from "../../../commons/types/users.ts"
import { auditedCollection as audit } from "../../../services/auditedCollection.ts"
import { db } from "../../../services/mongo.ts"

const router = Router()
const collection = "users"
const prefix = `/admin/${collection}`
const auditedCollection = audit(collection)

// /admin/users
router
  .route(prefix)
  .get(async (req, res) => {
    const { email } = req.query ?? {}
    const filters = email ? { email } : {}
    const response = await db.collection(collection).find(filters).toArray()
    res.json(response)
  })
  .post(async (req, res) => {
    const user: UserNew = {
      email: req?.user?.email,
      firstName: req?.user?.firstName,
      id: req?.user?.id,
      isActive: true,
      lastName: req?.user?.lastName,
      role: req?.user?.role === "admin" ? "admin" : "reader",
    }
    const response = await auditedCollection.insertOne(user)
    res.status(201).json({
      message: `User ${user.firstName} ${user.lastName} added. id: ${response?.insertedId}`,
    })
  })

export default router
