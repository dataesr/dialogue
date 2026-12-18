import { randomInt } from "node:crypto"

import { SPACE_TYPE } from "../../../../../../commons/types/spaces.ts"
import type { InvitationCode } from "../../../../../../commons/types/vintages.ts"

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
  for (const spaceType of SPACE_TYPE.map((type) => type.key as InvitationCode["spaceType"])) {
    let value: string
    do {
      value = getNewCode()
    } while (codes.some((code) => code.value === value) || (await exists(value)))
    codes.push({ closedAt: null, closedBy: null, spaceType, value })
  }
  return codes
}

export { generateInvitationCodes }
