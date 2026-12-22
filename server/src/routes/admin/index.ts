import { Router } from "express"

import answersRoutes from "./answers/index.ts"
import logsRoutes from "./audit-logs/index.ts"
import campaignsRoutes from "./campaigns/index.ts"
import formsRoutes from "./forms/index.ts"
import meRoutes from "./me/index.ts"
import structuresRoutes from "./structures/index.ts"
import usersRoutes from "./users/index.ts"

const router = Router()
router.use(answersRoutes)
router.use(campaignsRoutes)
router.use(formsRoutes)
router.use(logsRoutes)
router.use(meRoutes)
router.use(structuresRoutes)
router.use(usersRoutes)
export default router
