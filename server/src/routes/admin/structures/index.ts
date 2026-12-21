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
    const { limit = STRUCTURES_PER_PAGE, query = "", skip = 0 } = req?.query
    let response
    if (Number(query?.length ?? 0) > 0) {
      const search = query.toString()
        .split(/[\s"'’-]+/)
        .filter(Boolean)
        .map((word) => `"${word}"`)
        .join(' ');
      response = await db
        .collection(collection)
        .find({ $text: { $search: search } })
        .project({ name: 1, paysageId: 1, score: { $meta: "textScore" }, searchableText: 1, shortName: 1 })
        .sort({ score: { $meta: "textScore" } })
        .limit(Number(limit))
        .skip(Number(skip))
        .toArray();

    } else {
      response = await db.collection(collection).find().limit(Number(limit)).skip(Number(skip)).toArray()
    }
    res.json(response)
  })
  // It tooks 2'
  .post(async (_req, res) => {
    await db.collection(collection).drop()
    await db.collection(collection).createIndex(
      { name: "text", paysageId: "text", shortName: "text" },
      {
        default_language: "none",
        name: "searchableText",
        weights: { name: 3, paysageId: 2, shortName: 5 },
      },
    );
    let actions = []
    let skip = 0
    while (true) {
      const response = await fetch(`${PAYSAGE_API_URL}/structures?limit=${perPage}&skip=${skip}`, {
        headers: { "X-API-KEY": PAYSAGE_API_KEY },
      })
      const structures = await response.json()

      actions.push((structures?.data ?? []).map((structure: any) => {
        const document: Structure = {
          domains: [],
          name: structure?.currentName?.usualName ?? structure?.currentName?.nameEn,
          paysageId: structure.id,
        }
        let searchableText = `${structure.id} ${structure?.currentName?.usualName ?? structure?.currentName?.nameEn}`
        const shortName = structure?.currentName?.acronymFr ?? structure?.currentName?.acronymEn
        if (shortName) {
          document.shortName = shortName
          searchableText += ` ${shortName}`
        }
        document.searchableText = searchableText
        return { insertOne: { document } }
      }))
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