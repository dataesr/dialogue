import { useState } from "react"
import { useParams } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { Alert, Button, Text } from "@dataesr/dsfr-plus"

import type { InvitationCode } from "../../../../../../../../../server/src/types/vintage"

const roles: Record<InvitationCode["role"], string> = {
  reader: "Lecteur",
  respondent: "Répondant",
  validator: "Valideur",
}

export default function InvitationCodes({ codes }: { codes: InvitationCode[] }) {
  const { campaignId, vintageId } = useParams()
  const queryClient = useQueryClient()
  const [closing, setClosing] = useState<string>()
  const [error, setError] = useState(false)

  const closeCode = async (value: string) => {
    setClosing(value)
    setError(false)
    try {
      const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/codes/${encodeURIComponent(value)}/close`, {
        method: "PATCH",
      })
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      await queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
    } catch (error) {
      console.error("Erreur lors de la fermeture du code d'invitation", error)
      setError(true)
    } finally {
      setClosing(undefined)
    }
  }

  return (
    <>
      {error && <Alert description="Impossible de fermer le code d'invitation." variant="error" />}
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
                      <th>Rôle</th>
                      <th>Code</th>
                      <th>Statut</th>
                      <th>Fermé le</th>
                      <th>Fermé par</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {codes.map((code) => (
                      <tr key={code.value}>
                        <td>{roles[code.role]}</td>
                        <td>{code.value}</td>
                        <td>{code.closedAt ? "Fermé" : "Ouvert"}</td>
                        <td>{code.closedAt ? new Date(code.closedAt).toLocaleString("fr-FR") : "—"}</td>
                        <td>{code.closedBy ?? "—"}</td>
                        <td>
                          {!code.closedAt && (
                            <Button size="sm" variant="secondary" disabled={Boolean(closing)} onClick={() => closeCode(code.value)}>
                              Fermer
                            </Button>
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
