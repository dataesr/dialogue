import { Alert, Button, Col, Container, Modal, ModalContent, ModalTitle, Row, Tag, TagGroup, Text, Title } from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useContext, useState } from "react"

import type { Form } from "../../../../../server/src/commons/types/forms"
import Loader from "../../../components/loader"
import { AuthContext } from "../../../contexts/AuthContext"
import FormEditor from "./form"

type FormListItem = Omit<Form, "_id"> & { _id: string }

export default function Forms() {
  const { dialogRole } = useContext(AuthContext)
  if (dialogRole !== "admin") window.location.replace("/404")

  const [isOpen, setIsOpen] = useState<boolean>(false)
  const queryClient = useQueryClient()

  const {
    data: forms,
    isError,
    isLoading,
  } = useQuery<FormListItem[]>({
    queryKey: ["forms"],
    queryFn: async () => {
      const response = await fetch("/api/admin/forms")
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    },
  })

  return (
    <Container as="section" fluid>
      <Modal isOpen={isOpen} hide={() => setIsOpen(false)}>
        <ModalTitle>Créer un formulaire</ModalTitle>
        <ModalContent>
          {isOpen && (
            <FormEditor
              afterSubmit={() => {
                queryClient.invalidateQueries({ queryKey: ["forms"] })
                setIsOpen(false)
              }}
            />
          )}
        </ModalContent>
      </Modal>
      <Row>
        <Col xs={12} md={8}>
          <Title as="h2" className="fr-my-3w">
            Formulaires
          </Title>
        </Col>
        <Col xs={12} md={4} style={{ textAlign: "right" }}>
          <Button
            className="fr-my-3w"
            onClick={(event) => {
              event.preventDefault()
              setIsOpen(true)
            }}
            icon="add-line"
            size="sm"
          >
            Nouveau formulaire
          </Button>
        </Col>
      </Row>
      {isError && <Alert description="Erreur au chargement des formulaires" variant="error" />}
      {!isError && isLoading && (
        <>
          <Text>Chargement des formulaires</Text>
          <Loader />
        </>
      )}
      {!isError &&
        !isLoading &&
        ((forms ?? []).length === 0 ? (
          <div>Aucun formulaire</div>
        ) : (
          <div className="fr-table" id="table-0-component">
            <div className="fr-table__wrapper">
              <div className="fr-table__container">
                <div className="fr-table__content">
                  <table>
                    <thead>
                      <tr>
                        <th>Nom</th>
                        <th>Description</th>
                        <th>Mots-clés</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {(forms ?? []).map((form) => (
                        <tr key={form._id}>
                          <td>{form.name}</td>
                          <td>{form.description}</td>
                          <td>
                            <TagGroup>
                              {(form.tags ?? []).map((tag, index) => (
                                <Tag key={`${tag}-${index}`}>{tag}</Tag>
                              ))}
                            </TagGroup>
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {/* TODO: Add form to edit form */}
                            <Button size="sm" icon="edit-line" title="Editer" variant="secondary" onClick={() => {}} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ))}
    </Container>
  )
}
