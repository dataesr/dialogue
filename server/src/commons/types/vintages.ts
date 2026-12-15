import type { ObjectId } from "mongodb"

import type { Form } from "./forms.ts"
import type { Space } from "./spaces.ts"

export type VintageStatus = "draft" | "test" | "published" | "closed" | "archived"

export interface VintageForm {
  id: ObjectId
  order: number
}

type AffiliationType = "invitationCode+email" | "email"

export interface InvitationCode {
  value: string
  spaceType: "respondent" | "supervisor1" | "supervisor2"
  closedAt: Date | null
  closedBy: string | null
}

export interface Vintage {
  _id: ObjectId
  affiliationType?: AffiliationType
  campaignId: ObjectId
  campaignName?: string
  closesAt?: Date
  codes?: InvitationCode[]
  description?: string
  forms: VintageForm[]
  modifiedAt: Date
  modifiedBy: string
  name: string
  numberOfSpaces: number
  opensAt?: Date
  publishedAt?: Date
  shortDescription?: string
  spaces: Space[]
  status: VintageStatus
}

export type VintageNew = Omit<Vintage, "_id" | "forms" | "numberOfSpaces" | "modifiedBy" | "modifiedAt" | "spaces">

export type VintageLight = Omit<Vintage, "campaignId" | "campaignName" | "spaces">

export type VintageWithForms = Omit<Vintage, "forms"> & { forms: (Form & { order: number })[] }
