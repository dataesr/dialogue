import {
  Alert,
  Button,
  ButtonGroup,
  Col,
  Container,
  Link,
  Modal,
  ModalContent,
  ModalTitle,
  Row,
  Select,
  SelectOption,
  Text,
  Title,
} from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useParams } from "react-router-dom"

import type { Space, SpaceLight } from "../../../../../../../../../server/src/commons/types/spaces"
import type { Structure } from "../../../../../../../../../server/src/commons/types/structures"
import Loader from "../../../../../../../components/loader"
import SpaceForm from "./form"

const { VITE_PAYSAGE_URL } = import.meta.env

const SPACE_TYPE = [
  { key: "response", label: "Répondant" },
  { key: "supervision_s", label: "Superviseur niveau 1" },
  { key: "supervision_v", label: "Superviseur niveau 2" },
  { key: "admin", label: "Administrateur" },
]

export default function Spaces({ spaces = [] }: { spaces: SpaceLight[] }) {
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [isOpenSupervisors, setIsOpenSupervisors] = useState<boolean>(false)
  const [selectedSpace, setSelectedSpace] = useState<Space | undefined>()
  const [supervisorStatus, setSupervisorStatus] = useState("supervision_s")
  const queryClient = useQueryClient()
  const { campaignId, vintageId } = useParams()

  const { data: structures, isError, isLoading } = useQuery({
    queryKey: ["structures"],
    queryFn: async () => {
      const response = await fetch("/api/admin/structures?limit=10&skip=0")
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    }
  })

  const handleDelete = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>, spaceId: string) => {
    event.preventDefault()
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${spaceId}`, {
      headers: { "Content-Type": "application/json" },
      method: "DELETE",
    })
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
  }

  const handleAddSupervisor = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>, structure: Structure) => {
    event.preventDefault()
    let supervisors = [...(selectedSpace?.supervisors ?? []), { structureId: structure._id, type: supervisorStatus }]
    // Deduplicate supervisors
    supervisors = supervisors.filter((supervisor, index, self) => self.findIndex((_sup) => _sup.structureId === supervisor.structureId && _sup.type === supervisor.type) === index)
    selectedSpace.supervisors = supervisors
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${selectedSpace?._id}`, {
      body: JSON.stringify({ supervisors }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    })
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
  }

  const handleDeleteSupervisor = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>, structureId: string) => {
    event.preventDefault()
    const supervisors = selectedSpace?.supervisors.filter((supervisor) => supervisor.structureId !== structureId)
    selectedSpace.supervisors = supervisors
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${selectedSpace?._id}`, {
      body: JSON.stringify({ supervisors }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    })
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
  }

  return (
    <>
      {isError && <Alert description="Erreur au chargement des structures" variant="error" />}
      {!isError && isLoading && <><Text>Chargement des structures</Text><Loader /></>}
      {!isError && !isLoading && (
        <Container fluid>
          <Modal isOpen={isOpen} hide={() => setIsOpen(false)} size="lg">
            <ModalTitle>{selectedSpace ? `Prolonger - ${selectedSpace?.structure?.name}` : "Créer un espace"}</ModalTitle>
            <ModalContent>
              <SpaceForm
                afterSubmit={() => {
                  queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
                  setIsOpen(false)
                }}
                s={selectedSpace}
              />
            </ModalContent>
          </Modal>
          <Modal isOpen={isOpenSupervisors} hide={() => setIsOpenSupervisors(false)} size="lg">
            <ModalTitle>{`Superviseurs - ${selectedSpace?.structure?.name}`}</ModalTitle>
            <ModalContent>
              <ul>
                {selectedSpace?.supervisors.map((supervisor, index) =>
                  <li key={index}>
                    <Row>
                      <Col xs={12} sm={10}>
                        {selectedSpace?.supervisorsStructures.find((supervisorStructure) => supervisorStructure._id === supervisor.structureId).name} - {SPACE_TYPE.find((item) => item.key === supervisor.type)?.label ?? "Type inconnu"}
                      </Col>
                      <Col style={{ textAlign: "right" }} xs={12} sm={2}>
                        <Button color="error" icon="delete-bin-line" onClick={(event) => handleDeleteSupervisor(event, supervisor.structureId)} size="sm" title="Supprimer" variant="secondary" />
                      </Col>
                    </Row>
                  </li>
                )}
              </ul>
              <Select
                aria-label="Type d'espace"
                isRequired
                label="Type d'espace"
                onChange={(event) => setSupervisorStatus(event as string)}
                value={supervisorStatus}
              >
                <SelectOption key="supervision_s">Superviseur de niveau 1</SelectOption>
                <SelectOption key="supervision_v">Superviseur de niveau 2</SelectOption>
              </Select>
              <ul>
                {(structures as Structure[]).map((structure) =>
                  <li key={structure._id.toString()}>
                    <Row>
                      <Col>
                        {structure.name}
                      </Col>
                      <Col style={{ textAlign: "right" }}>
                        {!selectedSpace?.supervisors.map((supervisor) => supervisor.structureId).includes(structure?._id?.toString()) && <Button size="sm" variant="secondary" onClick={(event) => handleAddSupervisor(event, structure)}>
                          {`Ajouter en temps que ${SPACE_TYPE.find((item) => item.key === supervisorStatus)?.label ?? "Type inconnu"}`}
                        </Button>}
                      </Col>
                    </Row>
                  </li>
                )}
              </ul>
            </ModalContent>
          </Modal>
          <Row>
            <Col xs={12} md={8}>
              <Title as="h2">Espaces</Title>
            </Col>
            <Col xs={12} md={4} style={{ textAlign: "right" }}>
              <Button
                className="fr-mb-2w"
                onClick={(event) => {
                  event.preventDefault()
                  setSelectedSpace(undefined)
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
                            <th>Fermeture</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {(spaces ?? []).map((space: SpaceLight) => (
                            <tr key={space._id.toString()}>
                              <td>
                                <Link href={`${VITE_PAYSAGE_URL}/structures/${space.structureId}/presentation`} target="_blank">
                                  {space?.structure?.name ?? space?.structureId}
                                </Link>
                              </td>
                              <td>{SPACE_TYPE.find((item) => item.key === space.type)?.label ?? "Type inconnu"}</td>
                              <td>{space.closedAt?.toString()}</td>
                              <td>
                                <ButtonGroup align="right" isInlineFrom="sm" size="sm">
                                  <Button
                                    onClick={(event) => {
                                      event.preventDefault()
                                      setSelectedSpace(space)
                                      setIsOpenSupervisors(true)
                                    }}
                                    variant="secondary"
                                  >
                                    Superviseurs
                                  </Button>
                                  <Button
                                    onClick={(event) => {
                                      event.preventDefault()
                                      setSelectedSpace(space)
                                      setIsOpen(true)
                                    }}
                                    variant="secondary"
                                  >
                                    Prolonger
                                  </Button>
                                  <Button color="error" icon="delete-bin-line" onClick={(event) => handleDelete(event, space._id.toString())} title="Supprimer" variant="secondary" />
                                </ButtonGroup>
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
      )}
    </>
  )
}
