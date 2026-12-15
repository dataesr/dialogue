import { Router } from "express"

import { STRUCTURES_PER_PAGE } from "../../../commons/const.ts"
import type { Structure } from "../../../commons/types/structures.ts"
import { db } from "../../../services/mongo.ts"

const { PAYSAGE_API_KEY, PAYSAGE_API_URL } = process.env

const router = Router()
const collection = "structures"
const prefix = `/admin/${collection}`
const perPage = 1000

// /admin/structures
router
  .route(prefix)
  .get(async (req, res) => {
    const { limit = STRUCTURES_PER_PAGE, skip = 0 } = req?.query
    const response = await db.collection(collection).find().limit(Number(limit)).skip(Number(skip)).toArray()
    const structures: Structure[] = response.map((structure) => ({
      ...structure,
      searchableText: `${structure.paysageId} ${structure.name} ${structure.shortName}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(),
    }))
    res.json(structures)
  })
  // It tooks 30"
  .post(async (_req, res) => {
    await db.collection(collection).deleteMany()
    let actions = []
    let skip = 0
    while (true) {
      const response = await fetch(`${PAYSAGE_API_URL}/structures?limit=${perPage}&skip=${skip}`, {
        headers: { "X-API-KEY": PAYSAGE_API_KEY },
      })
      const structures = await response.json()
      actions.push((structures?.data ?? []).map((structure: any) => ({
        insertOne: {
          document: {
            domains: [],
            name: structure?.currentName?.usualName ?? structure?.currentName?.nameEn,
            paysageId: structure.id,
            shortName: structure?.currentName?.acronymFr ?? structure?.currentName?.acronymEn,
          }
        }
      })))
      skip += perPage
      if (structures.data.length < perPage) break
    }
    const actionsResponse = await db.collection(collection).bulkWrite(actions.flat(), { ordered: false })
    actions = []
    skip = 0
    while (true) {
      const response = await fetch(`${PAYSAGE_API_URL}/domains?limit=${perPage}&skip=${skip}`, {
        headers: { "X-API-KEY": PAYSAGE_API_KEY },
      })
      const domains = await response.json()
      actions.push((domains?.data ?? []).map((domain: any) => domain.structures.map((structure: any) => ({
        updateOne: {
          filter: { paysageId: structure.structureId },
          update: { $push: { domains: domain.domainName } }
        }
      }))))
      skip += perPage
      if (domains.data.length < perPage) break
    }
    await db.collection(collection).bulkWrite(actions.flat().flat(), { ordered: false })
    res.json(actionsResponse)
  })

export default router