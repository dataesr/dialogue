import { Alert, Button, Col, Container, Modal, ModalContent, ModalTitle, Row, Text, TextInput } from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useParams } from "react-router-dom"

import type { Form } from "../../../../../../../../../server/src/types/forms"
import Loader from "../../../../../../../components/loader"

type FormListItem = Omit<Form, "_id"> & { _id: string }

export default function LinkForm() {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [linkError, setLinkError] = useState(false)
  const { campaignId, vintageId } = useParams()
  const queryClient = useQueryClient()

  const linkForm = async (formId: string) => {
    setLinkError(false)
    const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/forms`, {
      body: JSON.stringify({ formId }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    })
    if (!response.ok) return setLinkError(true)
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
    setIsOpen(false)
  }

  const {
    data: forms = [],
    isError,
    isLoading,
  } = useQuery<FormListItem[]>({
    queryKey: ["forms"],
    queryFn: async () => {
      const response = await fetch("/api/admin/forms")
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    },
    enabled: isOpen,
  })

  const filteredForms = forms.filter((form) => form.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <>
      <Button size="sm" onClick={() => setIsOpen(true)}>
        Ajouter un formulaire au millésime
      </Button>
      <Modal isOpen={isOpen} hide={() => setIsOpen(false)} size="lg">
        <ModalTitle>Lier un formulaire</ModalTitle>
        <ModalContent>
          <Container>
            <form onSubmit={(e) => e.preventDefault()}>
              <Row verticalAlign="bottom">
                <Col xs={12} md={8}>
                  <TextInput label="Nom du formulaire" value={search} onChange={(e) => setSearch(e.target.value)} />
                </Col>
                <Col xs={12} md={4}>
                  <Button type="submit">Rechercher</Button>
                </Col>
              </Row>
              <Row>
                <Col>
                  {linkError && <Alert description="Erreur lors de la liaison du formulaire" variant="error" />}
                  {isError && <Alert description="Erreur au chargement des formulaires" variant="error" />}
                  {!isError && isLoading && <><Text>Chargement des formulaires</Text><Loader /></>}
                  {!isError && !isLoading && filteredForms.length === 0 && (
                    <Text>
                      <i>Aucun résultat</i>
                    </Text>
                  )}
                  {!isError && !isLoading && filteredForms.length > 0 && (
                    <ul>
                      {filteredForms.map((form) => (
                        <li key={form._id}>
                          <strong>{form.name}</strong>
                          <Text>
                            <i>{form.description}</i>
                          </Text>
                          <div>
                            <Button size="sm" color="brown-cafe-creme" onClick={() => linkForm(form._id)}>
                              Lier ce formulaire
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Col>
              </Row>
            </form>
          </Container>
        </ModalContent>
      </Modal>
    </>
  )
}
