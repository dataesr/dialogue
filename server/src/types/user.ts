import { ObjectId } from "mongodb"

type UserRole = "reader" | "respondent" | "respondent plus" | "validator"

export interface User {
  _id: ObjectId
  email: string
  firstName: string
  isActive?: boolean
  lastLoginAt?: Date
  lastName: string
  modifiedAt: Date
  modifiedBy: string
  role?: UserRole
}