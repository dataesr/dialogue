import type { ObjectId } from "mongodb"

export interface Structure {
  _id: ObjectId
  domains: string[]
  name: string
  paysageId: string
  searchableText: string
  shortName: string
}