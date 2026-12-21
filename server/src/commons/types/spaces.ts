import type { ObjectId } from "mongodb"

import type { Structure } from "./structures.ts"

type SupervisorType = "supervisor1" | "supervisor2"

interface Supervisor {
  structureId: string
  type: SupervisorType
}

export const SPACE_TYPE = [
  { isSupervisor: false, key: "respondent", label: "Répondant" },
  { isSupervisor: true, key: "supervisor1", label: "Superviseur de niveau 1" },
  { isSupervisor: true, key: "supervisor2", label: "Superviseur de niveau 2" },
]

export type SpaceType = "respondent" | "supervisor1" | "supervisor2"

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

export type SpaceNew = Omit<Space, '_id' | 'modifiedBy' | 'modifiedAt' | 'structure' | 'structureId'> & {
  structureId: string
}

// TODO
export type SpaceLight = Space