import { Router } from "express"
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { ObjectId } from "mongodb"

import { auditedCollection as audit } from "../../../services/auditedCollection.ts"
import { db } from "../../../services/mongo.ts"
import type { Campaign, CampaignNew } from "../../../types/campaign.ts"
import vintagesRoutes from "./vintages/index.ts"

const router = Router()
const collection = "campaigns"
const prefix = `/admin/${collection}`
const auditedCollection = audit(collection)
const vintagesCollection = "vintages"
const vintagesAuditedCollection = audit(vintagesCollection)

function userFromClaims(claims: AccessTokenClaims): AuthUser {
  return {
    id: claims.sub,
    email: (claims.email ?? '').toLowerCase(),
    role: claims.role ?? 'user',
    access: claims.access ?? [],
    aud: Array.isArray(claims.aud) ? claims.aud : claims.aud ? [claims.aud] : [],
    firstName: claims.firstName ?? null,
    lastName: claims.lastName ?? null,
  };
}

function createTokenVerifier(config: TokenVerifierConfig = {}): TokenVerifier {
  const jwksUrl = config.jwksUrl ?? process.env.SSO_JWKS_URL;
  if (!jwksUrl) {
    throw new Error(
      '[auth] A JWKS URL is required. Pass `jwksUrl` or set SSO_JWKS_URL ' +
      '(e.g. https://sso.domain.com/api/jwks.json).',
    );
  }
  const issuer = config.issuer ?? process.env.SSO_ISSUER;
  // `false` opts out on purpose, so `??` (not `||`) — an explicit opt-out must
  // not fall through to the environment.
  const audience = config.audience ?? process.env.SSO_AUDIENCE;
  const jwks = createRemoteJWKSet(new URL(jwksUrl));

  return {
    async verify(token) {
      try {
        // `jose` fait échouer la vérification quand `aud` ne contient aucune des
        // valeurs attendues — y compris quand le claim est absent. Un jeton
        // frappé depuis un hostname hors catalogue (`aud` vide) ne passe donc
        // pas, ce qui est le comportement voulu.
        const { payload } = await jwtVerify(token, jwks, {
          algorithms: ['RS256'],
          ...(issuer ? { issuer } : {}),
          ...(audience ? { audience } : {}),
        });

        // `jose` ne connaît que les claims standards ; les nôtres arrivent en
        // `unknown`. On n'assouplit le type que sur ceux-là, pas sur tout le
        // payload — la vérification garde son mordant là où elle compte.
        const claims = payload as typeof payload & Partial<AccessTokenClaims>;

        // Signature vérifiée ne veut pas dire jeton complet : sans `sub` ni
        // `email`, il n'y a pas d'utilisateur à former.
        if (!claims.sub || typeof claims.email !== 'string') return null;

        // La mise en forme appartient au contrat, pas à l'adaptateur : la
        // refaire ici, c'est se condamner à ce que les deux versions divergent
        // (casse de l'email, `aud` scalaire ou tableau…).
        return userFromClaims({ ...claims, sub: claims.sub, email: claims.email });
      } catch {
        return null;
      }
    },
  };
}

// /admin/campaigns
router.route(prefix)
  .get(async (req, res) => {
    const auth = req.headers.authorization
    if (!auth?.startsWith("Bearer ")) {
      res.status(401).json({ message: "Invalid \"Authorization\" header" })
    } else {
      const token = auth.slice(7)
      if (!token) return null
      const verifier = createTokenVerifier({ audience: "dialogue" })
      const verified = await verifier.verify(token)
      if (!verified.aud.includes("dialogue")) {
        res.status(401).json({ message: "This app is not one of your audiences." })
      } else {
        const response = await db.collection(collection).aggregate([
          { $match: {} },
          {
            $project: {
              modifiedAt: 0,
              modifiedBy: 0,
            }
          },
          {
            $lookup: {
              from: "vintages",
              localField: "_id",
              foreignField: "campaignId",
              as: "vintages",
            }
          },
          {
            $project: {
              _id: 1,
              name: 1,
              numberOfVintages: { $size: "$vintages" },
              shortName: 1,
              tagline: 1,
              validation: 1,
            }
          }
        ]).toArray()
        res.json(response)
      }
    }
  })
  .post(async (req, res) => {
    const campaign: CampaignNew = {
      name: req.body.name,
      validation: req.body.validation,
    }
    if (req.body?.shortName) campaign.shortName = req.body.shortName
    if (req.body?.tagline) campaign.tagline = req.body.tagline
    const errors: { name?: string, shortName?: string } = {}
    if (campaign.name.length < 2 || campaign.name.length > 255) errors.name = "The campaign name should have 2 to 255 characters"
    if (campaign?.shortName && (campaign.shortName.length < 2 || campaign.shortName.length > 64)) errors.shortName = "The campaign name should have 2 to 255 characters"
    if (Object.keys(errors).length > 0) return res.status(304).json({ message: Object.values(errors).join("\n") })
    const response = await auditedCollection.insertOne(campaign)
    res.status(201).json({
      message: `Campaign ${campaign.name} added. id: ${response?.insertedId}`,
    })
  })

router.route(`${prefix}/:campaignId`)
  .get(async (req, res) => {
    const _id = new ObjectId(req.params.campaignId)
    const response = await db.collection(collection).aggregate([
      { $match: { _id } },
      { $limit: 1 },
      {
        $lookup: {
          from: "vintages",
          localField: "_id",
          foreignField: "campaignId",
          as: "vintages",
          pipeline: [{
            $lookup: {
              from: "spaces",
              localField: "_id",
              foreignField: "vintageId",
              as: "spaces",
            }
          }, {
            $project: {
              _id: 1,
              closesAt: 1,
              name: 1,
              numberOfSpaces: { $size: "$spaces" },
              opensAt: 1,
              status: 1,
            }
          }]
        },
      }
    ]).toArray()
    if (response.length === 1) return res.status(200).json(response[0])
    res.status(404).json({ message: `No campaign found with id ${_id}` })
  })
  .patch(async (req, res) => {
    const _id = new ObjectId(req.params.campaignId)
    const { _id: _, ...campaign }: Campaign = req.body
    const errors: { name?: string, shortName?: string } = {}
    if (campaign.name.length < 2 || campaign.name.length > 255) errors.name = "The campaign name should have 2 to 255 characters"
    if (campaign?.shortName && (campaign.shortName.length < 2 || campaign.shortName.length > 64)) errors.shortName = "The campaign name should have 2 to 255 characters"
    if (Object.keys(errors).length > 0) return res.status(304).json({ message: Object.values(errors).join("\n") })
    const campaignId = new ObjectId(_id)
    const response = await auditedCollection.updateOne({ _id: campaignId }, { $set: { ...campaign } })
    res.status(200).json({
      message: `Campaign ${campaign.name} modified. id: ${response?._id}`,
    })
  })
  .delete(async (req, res) => {
    const _id = new ObjectId(req.params.campaignId)
    const response = await auditedCollection.deleteOne({ _id })
    res.status(200).json({
      message: `Campaign deleted. Number of campaigns deleted: ${response?.deletedCount}`
    })
  })

const changeStream = db.collection(collection).watch(
  [{ $match: { operationType: "delete" } }]
)
changeStream.on("change", next => {
  if (next.operationType !== "delete") return
  vintagesAuditedCollection.deleteMany({ campaignId: next.documentKey._id })
})

router.use(vintagesRoutes)

export default router