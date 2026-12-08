import { Router } from "express"
import { createRemoteJWKSet, jwtVerify } from "jose"

import adminRoutes from "./routes/admin/index.ts"

const router = Router()

function userFromClaims(claims: AccessTokenClaims): AuthUser {
  return {
    access: claims.access ?? [],
    aud: Array.isArray(claims.aud) ? claims.aud : claims.aud ? [claims.aud] : [],
    email: (claims.email ?? '').toLowerCase(),
    firstName: claims.firstName ?? null,
    id: claims.sub,
    lastName: claims.lastName ?? null,
    role: claims.role ?? 'user',
  }
}

function createTokenVerifier(config: TokenVerifierConfig = {}): TokenVerifier {
  const jwksUrl = config.jwksUrl ?? process.env.SSO_JWKS_URL
  if (!jwksUrl) {
    throw new Error(
      '[auth] A JWKS URL is required. Pass `jwksUrl` or set SSO_JWKS_URL ' +
      '(e.g. https://sso.domain.com/api/jwks.json).',
    )
  }
  const issuer = config.issuer ?? process.env.SSO_ISSUER
  // `false` opts out on purpose, so `??` (not `||`) — an explicit opt-out must
  // not fall through to the environment.
  const audience = config.audience ?? process.env.SSO_AUDIENCE
  const jwks = createRemoteJWKSet(new URL(jwksUrl))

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
        })

        // `jose` ne connaît que les claims standards ; les nôtres arrivent en
        // `unknown`. On n'assouplit le type que sur ceux-là, pas sur tout le
        // payload — la vérification garde son mordant là où elle compte.
        const claims = payload as typeof payload & Partial<AccessTokenClaims>

        // Signature vérifiée ne veut pas dire jeton complet : sans `sub` ni
        // `email`, il n'y a pas d'utilisateur à former.
        if (!claims.sub || typeof claims.email !== 'string') return null

        // La mise en forme appartient au contrat, pas à l'adaptateur : la
        // refaire ici, c'est se condamner à ce que les deux versions divergent
        // (casse de l'email, `aud` scalaire ou tableau…).
        return userFromClaims({ ...claims, sub: claims.sub, email: claims.email })
      } catch {
        return null
      }
    },
  }
}

router.use(async (req, res, next) => {
  const authorization = req?.headers?.authorization
  console.log("authorization", authorization)
  if (!authorization) return res.status(403).json({ error: "No credentials sent!" })
  if (!authorization.startsWith("Bearer ")) return res.status(401).json({ error: "Invalid credentials send!" })
  const token = authorization.slice(7)
  console.log("token", token)
  if (!token) return res.status(401).json({ error: "Invalid credentials send!" })
  const verifier = createTokenVerifier({ audience: "dialogue" })
  const verified = await verifier.verify(token)
  console.log("verified", verified)
  if (!verified?.aud?.includes("dialogue")) return res.status(401).json({ error: "Unauthorized, this app is not one of your audiences." })
  next()
})

router.use(adminRoutes)
export default router