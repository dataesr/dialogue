import type { ObjectId } from "mongodb"

import type { Structure } from "./structure.ts"

type SupervisorType = "supervision_s" | "supervision_v"

interface Supervisor {
  structureId: string
  type: SupervisorType
}

export type SpaceType = "response" | "supervision_s" | "supervision_v" | "admin"

export interface Space {
  _id: ObjectId
  closedAt?: Date
  closedBy?: string
  // TODO: est-ce un champ libre ou bien est-ce un select parmi une liste de raisons ?
  closureReason?: string
  modifiedAt: Date
  modifiedBy: string
  structure: Structure
  structureId: ObjectId
  supervisors: Supervisor[]
  type: SpaceType
  vintageId: ObjectId
}

export type SpaceNew = Omit<Space, '_id' | 'modifiedBy' | 'modifiedAt' | 'structureId'> & {
  structureId: string
}

// TODO
export type SpaceLight = Space