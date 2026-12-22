import { Alert, Button, ButtonGroup, Text } from "@dataesr/dsfr-plus"
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useParams } from "react-router-dom"

import type { InvitationCode } from "../../../../../../../../../server/src/commons/types/vintages"
import CopyButton from "../../../../../../../components/copy-button"

const spaceTypes: Record<InvitationCode["spaceType"], string> = {
  respondent: "Répondant",
  supervisor1: "Supervisor niveau 1",
  supervisor2: "Supervisor niveau 2",
}

export type InvitationCodeDisplay = InvitationCode & { closedByName?: string | null }

export default function InvitationCodes({ codes }: { codes: InvitationCodeDisplay[] }) {
  const { campaignId, vintageId } = useParams()
  const queryClient = useQueryClient()
  const [revoking, setRevoking] = useState<string>()
  const [error, setError] = useState(false)

  const revokeCode = async (value: string) => {
    setRevoking(value)
    setError(false)
    try {
      const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/codes/${encodeURIComponent(value)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke" }),
      })
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      await queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] }) // Attention, la clé doit être identique à la query de l'appelant
    } catch (error) {
      console.error("Erreur lors de la révocation du code d'invitation", error)
      setError(true)
    } finally {
      setRevoking(undefined)
    }
  }

  return (
    <>
      {error && <Alert description="Erreur lors de la révocation du code d'invitation" variant="error" />}
      {codes.length === 0 ? (
        <Text>Aucun code d'invitation disponible.</Text>
      ) : (
        <div className="fr-table">
          <div className="fr-table__wrapper">
            <div className="fr-table__container">
              <div className="fr-table__content">
                <table>
                  <thead>
                    <tr>
                      <th>Type d'espace</th>
                      <th>Code</th>
                      <th>Révocation</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {[...codes].sort((a, b) => spaceTypes[a.spaceType].localeCompare(spaceTypes[b.spaceType], "fr")).map((code) => (
                      <tr key={code.value}>
                        <td>
                          <span className={code.closedAt ? "dialogue-text--disabled" : ""}>{spaceTypes[code.spaceType]}</span>
                        </td>
                        <td>
                          <span className={code.closedAt ? "dialogue-text--disabled" : ""}>
                            {code.value}
                            <CopyButton text={code.value} />
                          </span>
                        </td>
                        <td>
                          {code.closedAt ? `${(new Date(code.closedAt)).toLocaleString("fr-FR").split(" ")[0]} par ${code.closedByName || "Utilisateur inconnu"}` : ""}
                        </td>
                        <td>
                          {!code.closedAt && (
                            <ButtonGroup align="right" isInlineFrom="sm" size="sm">
                              <Button color="error" disabled={Boolean(revoking)} onClick={() => revokeCode(code.value)} variant="secondary">
                                Révoquer
                              </Button>
                            </ButtonGroup>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
