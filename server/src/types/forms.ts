import type { ObjectId } from "mongodb"

export interface Form {
  _id: ObjectId
  addedAt: Date
  addedBy: string
  description: string
  form: unknown
  name: string
  tags: string[]
}

export type FormNew = Omit<Form, "_id" | "addedAt" | "addedBy">
