import { Button, Col, Container, Link, Modal, ModalContent, ModalTitle, Row, Title } from "@dataesr/dsfr-plus"
import { useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useParams } from "react-router-dom"

import { SPACE_TYPE, type SpaceLight } from "../../../../../../../../../server/src/commons/types/spaces"
import SpaceForm from "./form"

export default function Spaces({ spaces = [] }: { spaces: SpaceLight[] }) {
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const queryClient = useQueryClient()
  const { campaignId, vintageId } = useParams()

  return (
    <Container fluid>
      <Modal isOpen={isOpen} hide={() => setIsOpen(false)} size="lg">
        <ModalTitle>Créer un espace</ModalTitle>
        <ModalContent>
          <SpaceForm
            afterSubmit={() => {
              queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
              setIsOpen(false)
            }}
          />
        </ModalContent>
      </Modal>
      <Row>
        <Col xs={12} md={8}>
          <Title as="h2">Espaces</Title>
        </Col>
        <Col xs={12} md={4} style={{ textAlign: "right" }}>
          <Button
            className="fr-my-3w"
            icon="add-line"
            onClick={(event) => {
              event.preventDefault()
              setIsOpen(true)
            }}
            size="sm"
          >
            Nouvel espace
          </Button>
        </Col>
      </Row>
      <Row>
        <Col>
          <div className="fr-table" id="table-0-component">
            <div className="fr-table__wrapper">
              <div className="fr-table__container">
                <div className="fr-table__content">
                  <table>
                    <thead>
                      <tr>
                        <th>Etablissement</th>
                        <th>Type d'espace</th>
                        <th>Date de fermeture</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(spaces ?? []).map((space: SpaceLight) => (
                        <tr key={space._id.toString()}>
                          <td>
                            <Link href={`./espaces/${space._id}`}>
                              {space?.structure?.name ?? space?.structureId}
                            </Link>
                          </td>
                          <td>{SPACE_TYPE.find((item) => item.key === space.type)?.label ?? "Type inconnu"}</td>
                          <td>{space?.closedAt ? (new Date(space.closedAt))?.toLocaleString("fr-FR").split(" ")[0] : ""}</td>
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
