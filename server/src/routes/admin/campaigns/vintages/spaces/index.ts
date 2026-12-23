import { Router } from "express"
import { ObjectId } from "mongodb"

import type { Space, SpaceNew } from "../../../../../commons/types/spaces.ts"
import { getContext } from "../../../../../services/auditContext.ts"
import { auditedCollection as audit } from "../../../../../services/auditedCollection.ts"
import { db } from "../../../../../services/mongo.ts"

const router = Router()
const collection = "spaces"
const prefix = `/admin/campaigns/:campaignId/vintages/:vintageId/${collection}`
const auditedCollection = audit(collection)

// /admin/campaigns/:campaignId/vintages/:vintageId/spaces
router.route(prefix)
  .get(async (req, res) => {
    const { userDomain, userRole } = getContext()
    const vintageId = new ObjectId(req.params.vintageId)
    let filters = { vintageId }
    if (userRole !== "admin") {
      const structures = await db.collection("structures").find({ domains: userDomain }).toArray()
      const structuresIds = structures.map((structure) => structure.paysageId)
      const spaces = await db.collection("spaces").find({ structureId: { $in: structuresIds } }).toArray()
      const spacesIds = spaces.map((space) => space._id)
      filters = { ...filters, _id: { $in: spacesIds } }
    }
    const response = await db.collection(collection).find(filters).toArray()
    res.json(response)
  })
  .post(async (req, res) => {
    const vintageId = new ObjectId(req.params.vintageId)
    const space: SpaceNew = {
      structureId: req.body.structureId,
      supervisors: req.body?.supervisors ?? [],
      type: req.body.type,
      vintageId,
    }
    if ((req.body?.closedAt ?? "").length > 0) space.closedAt = req.body.closedAt
    if (req.body?.closedBy) space.closedBy = req.body.closedBy
    if (req.body?.closureReason) space.closureReason = req.body.closureReason
    const response = await auditedCollection.insertOne(space)
    res.status(201).json({
      message: `Space added. id: ${response?.insertedId}`,
    })
  })

// /admin/campaigns/:campaignId/vintages/:vintageId/spaces/:spaceId
router.route(`${prefix}/:spaceId`)
  .get(async (req, res) => {
    const _id = new ObjectId(req.params.spaceId)
    const response = await db.collection(collection).aggregate([
      { $match: { _id } },
      {
        $lookup: {
          from: "users",
          localField: "modifiedBy",
          foreignField: "_id",
          as: "modifiedBy",
          pipeline: [{ $project: { _id: 0, firstName: 1, lastName: 1 } }],
        },
      },
      {
        $lookup: {
          from: "vintages",
          localField: "vintageId",
          foreignField: "_id",
          as: "vintage",
          pipeline: [{ $project: { _id: 0, name: 1, campaignId: 1 } }],
        },
      },
      { $set: { vintage: { $first: "$vintage" } } },
      {
        $lookup: {
          from: "campaigns",
          localField: "vintage.campaignId",
          foreignField: "_id",
          as: "campaign",
          pipeline: [{ $project: { _id: 0, name: 1 } }],
        },
      },
      {
        $lookup: {
          from: "structures",
          localField: "structureId",
          foreignField: "paysageId",
          as: "structure",
          pipeline: [{ $project: { _id: 0, name: 1 } }, { $limit: 1 }],
        },
      },
      {
        $lookup: {
          from: "authorisations",
          localField: "_id",
          foreignField: "spaceId",
          as: "authorisations",
          pipeline: [
            { $project: { _id: 1, role: 1, userId: 1 } },
            { $lookup: {
                from: "users",
                localField: "userId",
                foreignField: "_id",
                as: "user",
                pipeline: [{ $project: { _id: 0, firstName: 1, lastName: 1 } }],
            }},
            { $set: { user: { $first: "$user" } } },
            { $set: { firstName: "$user.firstName" } },
            { $set: { lastName: "$user.lastName" } },
            { $project: { user: 0 } },
          ],
        },
      },
      {
        $lookup: {
          from: "structures",
          localField: "supervisors.structureId",
          foreignField: "_id",
          as: "supervisorsStructures",
          pipeline: [{ $project: { _id: 1, name: 1 } }],
        },
      },
      {
        $project: {
          _id: 1,
          authorisations: 1,
          campaignId: "$vintage.campaignId",
          campaignName: { $first: "$campaign.name" },
          closedAt: 1,
          modifiedAt: 1,
          modifiedBy: { $first: "$modifiedBy" },
          structureId: 1,
          structureName: { $first: "$structure.name" },
          supervisors: 1,
          supervisorsStructures: 1,
          type: 1,
          vintageId: 1,
          vintageName: "$vintage.name",
        },
      },
    ]).toArray();
    if (response.length === 1) return res.status(200).json(response[0])
    res.status(404).json({ message: `No space found with id ${_id}` })
  })
  .patch(async (req, res) => {
    const _id = new ObjectId(req.params.spaceId)
    const vintageId = new ObjectId(req.params.vintageId)
    const { _id: _i, closedAt, supervisors, vintageId: _v, ...space }: Space = req.body
    const spaceId = new ObjectId(_id)
    const supervisorsWithIds = supervisors.map((supervisor) => ({ ...supervisor, structureId: new ObjectId(supervisor.structureId) }))
    const response = await auditedCollection.updateOne({ _id: spaceId }, { $set: { ...space, closedAt: closedAt && closedAt?.toString()?.length > 0 ? closedAt : undefined, supervisors: supervisorsWithIds, vintageId } })
    res.status(200).json({
      message: `Space modified. id: ${response?._id}`,
    })
  })
  .delete(async (req, res) => {
    const _id = new ObjectId(req.params.spaceId)
    const response = await auditedCollection.deleteOne({ _id })
    res.status(200).json({
      message: `Space deleted. Number of spaces deleted: ${response?.deletedCount}`
    })
  })

export default router
