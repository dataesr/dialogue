import { Router } from "express";

import { db } from "../../../services/mongo.ts";

const router = Router();
const collection = "forms";
const prefix = `/admin/${collection}`;

// /admin/forms
router.route(prefix).get(async (_req, res) => {
  // return all forms
  const response = await db.collection(collection).find().toArray();
  res.json(response);
});

export default router;
