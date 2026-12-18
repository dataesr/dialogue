import type { ObjectId } from "mongodb"

export const USER_ROLE = [
  { key: "reader", label: "Lecteur" },
  { key: "contributor", label: "Contributeur" },
  { key: "contributor+", label: "Contributeur +" },
  { key: "validator", label: "Valideur" },
  { key: "admin", label: "Administrateur" },
]

export type UserRole = "reader" | "contributor" | "contributor+" | "validator" | "admin"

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

export type UserNew = Omit<User, '_id' | 'modifiedBy' | 'modifiedAt'>