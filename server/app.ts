import "dotenv/config"
import express, { type Express } from "express"
import { createRemoteJWKSet, jwtVerify } from "jose"
import path from "path"

import { APP_NAME } from "./src/commons/const.ts"
import router from "./src/router.ts"
import { runWithContext } from "./src/services/auditContext.ts"
import { db } from "./src/services/mongo.ts"

const app: Express = express()
const apiRoute = "/api"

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

app.use(express.json())
app.use(apiRoute, async (req, res, next) => {
  const authorization = req?.headers?.authorization
  if (!authorization) return res.status(403).json({ error: "No credentials sent!" })
  if (!authorization.startsWith("Bearer ")) return res.status(401).json({ error: "Invalid credentials send!" })
  const token = authorization.replace("Bearer ", "")
  if (!token) return res.status(401).json({ error: "Invalid credentials send!" })
  const verifier = createTokenVerifier({ audience: APP_NAME })
  const verified = await verifier.verify(token)
  if (!verified?.aud?.includes(APP_NAME)) {
    console.log("token", token)
    console.log("verified", verified)
    return res.status(401).json({ error: "Unauthorized, this app is not one of your audiences." })
  }
  req.user = {
    ...verified,
    domains: verified?.email.split("@")?.[1]
  }
  const filters = verified?.email ? { email: verified.email } : {}
  const response = await db.collection("users").find(filters).toArray()
  if (response.length > 0) {
    req._id = response[0]._id
    req.role = response[0].role
  }
  next()
})
app.use(apiRoute, (req, _res, next) => {
  runWithContext(
    {
      userEmail: req?.user?.email,
      userId: req?._id,
      userName: `${req?.user?.firstName} ${req?.user?.lastName}`,
      userRole: req?.role,
    },
    next,
  )
})
app.use(apiRoute, router)

const distPath = path.resolve(import.meta.dirname, "./dist")
app.use(express.static(distPath))

app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api")) return next()
  res.sendFile(path.join(distPath, "index.html"))
})

app.listen(3000)