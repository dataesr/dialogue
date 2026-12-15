import { randomInt } from "node:crypto"

import type { InvitationCode } from "../commons/types/vintages.ts"

function getNewCode(longueur = 8) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
  let code = ""
  for (let i = 0; i < longueur; i++) {
    code += alphabet[randomInt(alphabet.length)]
  }
  return code
}

async function generateInvitationCodes(exists: (value: string) => Promise<boolean>): Promise<InvitationCode[]> {
  const codes: InvitationCode[] = []
  for (const spaceType of ["respondent", "supervisor1", "supervisor2"] as const) {
    let value: string
    do {
      value = getNewCode()
    } while (codes.some((code) => code.value === value) || (await exists(value)))
    codes.push({ value, spaceType, closedAt: null, closedBy: null })
  }
  return codes
}

export { generateInvitationCodes }
