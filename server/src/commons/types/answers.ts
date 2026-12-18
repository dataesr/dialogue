import type { ObjectId } from "mongodb"

type AnswerStatus = "active" | "inactive"

export interface Answer {
  _id: ObjectId
  modifiedAt: Date
  modifiedBy: string
  userId: ObjectId
  formId: ObjectId
  spaceId: ObjectId
  status?: AnswerStatus
}

export type AnswerNew = Omit<Answer, '_id' | 'modifiedBy' | 'modifiedAt' | 'status'>