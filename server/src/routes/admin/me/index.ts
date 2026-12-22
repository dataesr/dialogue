import { Router } from "express"

import { getContext } from "../../../services/auditContext.ts"
import { db } from "../../../services/mongo.ts"

const router = Router()
const prefix = "/admin/me"

router.route(`${prefix}/campaigns`)
  .get(async (_req, res) => {
    const { userId } = getContext()
    let authorisations = await db.collection("authorisations").find({ userId }).toArray()
    const spacesIds = authorisations.map((authorisation) => authorisation.spaceId)
    let spaces = await db.collection("spaces").find({ _id: { $in: spacesIds } }).toArray()
    const vintagesIds = spaces.map((space) => space.vintageId)
    let vintages = await db.collection("vintages").find({ _id: { $in: vintagesIds } }).toArray()
    const campaignsIds = vintages.map((vintage) => vintage.campaignId)
    const campaigns = await db.collection("campaigns").find({ _id: { $in: campaignsIds } }).toArray()
    vintages = vintages.map((vintage) => {
      const campaign = campaigns.find((campaign) => campaign._id.toString() === vintage.campaignId.toString())
      return { ...vintage, campaign }
    })
    spaces = spaces.map((space) => {
      const vintage = vintages.find((vintage) => vintage._id.toString() === space.vintageId.toString())
      return { ...space, vintage }
    })
    authorisations = authorisations.map((authorisation) => {
      const space = spaces.find((space) => space._id.toString() === authorisation.spaceId.toString())
      return { ...authorisation, space }
    })
    return res.status(200).json(authorisations)
  })

export default router