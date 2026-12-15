import { Alert, Button, Col, Container, Row } from "@dataesr/dsfr-plus"
import { useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"

import type { Form } from "../../../../../../../../../server/src/commons/types/forms"
import CopyButton from "../../../../../../../components/copy-button"

type FormListItem = Omit<Form, "_id"> & { _id: string; order?: number }

const sortByOrder = (forms: FormListItem[]) => [...forms].sort((a, b) => (a.order ?? 100) - (b.order ?? 100)) // 100 pour les placer à la fin si par de order
const ids = (forms: FormListItem[]) => forms.map((form) => form._id)

export default function LinkedForms({ forms }: { forms: FormListItem[] }) {
  const { campaignId, vintageId } = useParams()
  const queryClient = useQueryClient()
  const [sortedForms, setSortedForms] = useState(() => sortByOrder(forms))
  const [savedIds, setSavedIds] = useState(() => ids(sortByOrder(forms)))
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [saveError, setSaveError] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  useEffect(() => {
    const sorted = sortByOrder(forms)
    setSortedForms(sorted)
    setSavedIds(ids(sorted))
  }, [forms])

  const hasChanged = ids(sortedForms).join() !== savedIds.join()

  const moveBefore = (targetId: string) => {
    if (!draggedId || draggedId === targetId) return // rien à faire si même élément : optimisation

    const dragged = sortedForms.find((item) => item._id === draggedId)
    if (!dragged) return // si find() renvoie undefined

    const rest = sortedForms.filter((item) => item._id !== draggedId) // nouveau tableau sans l'élément déplacé

    rest.splice(
      // insertion avant la cible. TODO: A voir comment insérer en derniere position
      rest.findIndex((item) => item._id === targetId),
      0,
      dragged,
    )

    setSortedForms(rest)
  }

  const saveOrder = async () => {
    setSaveError(false)
    const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/forms/order`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formIds: ids(sortedForms) }),
    })
    if (!response.ok) return setSaveError(true)
    setSavedIds(ids(sortedForms))
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
  }

  const deleteForm = async (formId: string) => {
    setDeleteError(false)
    try {
      const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/forms/order`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId }),
      })
      if (!response.ok) {
        setDeleteError(true)
        return
      }
      queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
    } catch {
      setDeleteError(true)
    }
  }

  return (
    <Container fluid>
      <Row>
        <Col xs={12}>
          {saveError && <Alert description="Erreur lors de la sauvegarde de l'ordre" variant="error" />}
          {deleteError && <Alert description="Erreur lors de la suppression du formulaire" variant="error" />}
          <div style={{ textAlign: "right" }}>
            <Button size="sm" disabled={!hasChanged} onClick={saveOrder} variant="secondary">
              Sauvegarder l'ordre
            </Button>
          </div>
          <div className="fr-table">
            <div className="fr-table__wrapper">
              <div className="fr-table__container">
                <div className="fr-table__content">
                  <table>
                    <thead>
                      <tr>
                        <th title="Ordre" style={{ width: "50px" }}>
                          #
                        </th>
                        <th>Nom du formulaire</th>
                        <th>Id</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {sortedForms.map((form) => (
                        <tr
                          key={form._id}
                          draggable
                          onDragStart={() => setDraggedId(form._id)} // sauvegarde de l'id en cours de déplacement
                          onDragOver={(e) => {
                            e.preventDefault() // pour accepter le drop
                            moveBefore(form._id) // place l'élément avant celui survolé
                          }}
                          onDragEnd={() => setDraggedId(null)} // fin du drag
                          style={{ cursor: "grab" }}
                        >
                          <td>{sortedForms.indexOf(form) + 1}</td>
                          <td>{form.name}</td>
                          <td>
                            {form._id}
                            <CopyButton text={form._id} />
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <Button size="sm" color="error" icon="delete-bin-line" title="Supprimer" variant="secondary" onClick={() => deleteForm(form._id)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  )
}
