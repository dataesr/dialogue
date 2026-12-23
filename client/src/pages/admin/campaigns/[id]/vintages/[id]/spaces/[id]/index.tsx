import {
  Alert,
  Breadcrumb,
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
  useToast,
} from "@dataesr/dsfr-plus"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"
import { useContext, useState } from "react"
import { useParams } from "react-router-dom"

import { SPACE_TYPE } from "../../../../../../../../../../server/src/commons/types/spaces"
import type { Structure } from "../../../../../../../../../../server/src/commons/types/structures"
import { type UserRole, USER_ROLE } from "../../../../../../../../../../server/src/commons/types/users"
import Loader from "../../../../../../../../components/loader"
import SearchableSelect from "../../../../../../../../components/select"
import { AuthContext } from "../../../../../../../../contexts/AuthContext"
import Answers from "../../answers/index"
import SpaceForm from "../form"

export default function Space() {
  const { dialogRole } = useContext(AuthContext)
  if (dialogRole !== "admin") window.location.replace("/404")

  const { campaignId, spaceId, vintageId } = useParams()
  const [isOpenSupervisors, setIsOpenSupervisors] = useState<boolean>(false)
  const [paysageId, setPaysageId] = useState<string>("")
  const [structureQuery, setStructureQuery] = useState<string>("")
  const [supervisorStatus, setSupervisorStatus] = useState("supervisor1")
  const queryClient = useQueryClient()
  const { toast } = useToast()

  let displayToast = (p0: { autoDismissAfter: number, description: string, title: string, type: "error" | "info" | "success" | "warning" }) => { }

  if (toast) {
    displayToast = ({ autoDismissAfter = 0, description, title, type }: { autoDismissAfter?: number, description: string, title: string, type: "error" | "info" | "success" | "warning" }) => {
      toast({
        autoDismissAfter,
        description,
        title,
        type,
      })
    }
  }

  const { data: space, isError, isLoading } = useQuery({
    queryKey: ["campaigns", campaignId, "vintages", vintageId, "spaces", spaceId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${spaceId}`)
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    }
  })

  const { data: structures, isError: isErrorStructures, isLoading: isloadingStructures } = useQuery({
    placeholderData: keepPreviousData,
    queryKey: ["structures", structureQuery],
    queryFn: async () => {
      const response = await fetch(`/api/admin/structures?limit=10&query=${structureQuery}&skip=0`)
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    }
  })

  const handleUserRole = async (authorisationId: string, role: UserRole) => {
    const response = await fetch(`/api/admin/invitation-codes/authorisations/${authorisationId}`, {
      body: JSON.stringify({ role }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    })
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId, "spaces", spaceId] })
    if (response.status === 200) {
      await response.json()
      displayToast({
        autoDismissAfter: 5000,
        description: "Le rôle de cet utilisateur a bien été modifié",
        title: "Succès",
        type: "success",
      })
    } else {
      displayToast({
        autoDismissAfter: 0,
        description: "Erreur rencontrée lors de la modification du rôle de cet utilisateur",
        title: "Erreur",
        type: "error",
      })
    }
  }

  // const handleAddSupervisor = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>, structure: Structure) => {
  //   event.preventDefault()
  //   let supervisors = [...(space?.supervisors ?? []), { structureId: structure._id, type: supervisorStatus }]
  //   // Deduplicate supervisors
  //   supervisors = supervisors.filter((supervisor, index, self) => self.findIndex((_sup) => _sup.structureId === supervisor.structureId && _sup.type === supervisor.type) === index)
  //   space.supervisors = supervisors
  //   await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${spaceId}`, {
  //     body: JSON.stringify({ supervisors }),
  //     headers: { "Content-Type": "application/json" },
  //     method: "PATCH",
  //   })
  //   queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
  // }
  const handleAddSupervisor = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    event.preventDefault()
    let supervisors = [...(space?.supervisors ?? []), { paysageId, type: supervisorStatus }]
    // Deduplicate supervisors
    supervisors = supervisors.filter((supervisor, index, self) => self.findIndex((_sup) => _sup.paysageId === supervisor.paysageId && _sup.type === supervisor.type) === index)
    space.supervisors = supervisors
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${spaceId}`, {
      body: JSON.stringify({ supervisors }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    })
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
    setPaysageId("")
    setStructureQuery("")
    setSupervisorStatus("supervisor1")
    setIsOpenSupervisors(false)
  }

  const handleDeleteSupervisor = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>, structureId: string) => {
    event.preventDefault()
    const supervisors = space?.supervisors.filter((supervisor) => supervisor.structureId !== structureId)
    space.supervisors = supervisors
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${spaceId}`, {
      body: JSON.stringify({ supervisors }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    })
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
  }

  return (
    <Container fluid>
      {isError && <Alert description="Erreur au chargement de l'espace" variant="error" />}
      {isErrorStructures && <Alert description="Erreur au chargement des établissements" variant="error" />}
      {!isError && isLoading && <><Text>Chargement de l'espace</Text><Loader /></>}
      {!isErrorStructures && isloadingStructures && <><Text>Chargement des établissements</Text><Loader /></>}
      {!isError && !isLoading && !isErrorStructures && !isloadingStructures && space && (
        <>
          <Modal isOpen={isOpenSupervisors} hide={() => setIsOpenSupervisors(false)} size="lg">
            <ModalTitle>{`Superviseurs - ${space?.structureName}`}</ModalTitle>
            <ModalContent>
              <ul>
                {space?.supervisors.map((supervisor, index) =>
                  <li key={index}>
                    <Row>
                      <Col xs={12} sm={10}>
                        {space?.supervisorsStructures?.find((supervisorStructure) => supervisorStructure._id === supervisor.structureId)?.name} - {SPACE_TYPE.find((item) => item.key === supervisor.type)?.label ?? "Type inconnu"}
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
                {SPACE_TYPE
                  .filter((type) => type.isSupervisor)
                  .map(({ key, label }) => <SelectOption key={key}>{label}</SelectOption>)}
              </Select>
              <SearchableSelect
                aria-label="Rechercher un établissement par identifiant, nom ou acronyme..."
                fullWidth
                icon="search-line"
                label={paysageId ? <>{paysageId}</> : <>Établissement <span className="fr-badge fr-badge--sm fr-ml-1v">{structures.length}</span></>}
                size="sm"
              >
                <SearchableSelect.Search
                  onChange={(e) => { e.preventDefault(); setStructureQuery(e.target.value) }}
                  placeholder="Rechercher un établissement par identifiant, nom ou acronyme..."
                  value={structureQuery}
                />
                <SearchableSelect.Content maxHeight="300px">
                  {(structures as Structure[])
                    .map((structure) => (
                      <SearchableSelect.Option
                        key={structure._id.toString()}
                        onClick={() => setPaysageId(structure.paysageId)}
                        value={structure.paysageId}
                      >
                        {structure.name} {structure?.shortName && ` (${structure.shortName})`}
                      </SearchableSelect.Option>
                    ))}
                  {(structures as Structure[])
                    .length === 0 && (
                      <SearchableSelect.Empty>Aucun établissement trouvé</SearchableSelect.Empty>
                    )}
                </SearchableSelect.Content>
              </SearchableSelect>
              <ButtonGroup align="right" className="fr-mt-2w" isInlineFrom="sm" size="sm">
                <Button disabled={paysageId === ""} onClick={(event) => handleAddSupervisor(event)}>Valider</Button>
              </ButtonGroup>
            </ModalContent>
          </Modal>
          <Row>
            <Col xs={12} md={12}>
              <Breadcrumb>
                <Link href="/">Campagnes</Link>
                <Link href={`/campagnes/${campaignId}`}>Campagne {space.campaignName}</Link>
                <Link href={`/campagnes/${campaignId}/millesimes/${vintageId}`}>Millésime {space.vintageName}</Link>
                <Link>Espace</Link>
              </Breadcrumb>
            </Col>
          </Row>

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <Title className="fr-my-3w">Espace de type {SPACE_TYPE.find((type) => type?.key === space?.type)?.label} pour l'établissement {space?.structureName}</Title>
              <Text className="fr-text-mention--grey" size="xs">
                <i>
                  Dernière modification le {(new Date(space.modifiedAt)).toLocaleString("fr-FR").split(" ")[0]} par {space?.modifiedBy?.firstName} {space?.modifiedBy?.lastName}
                </i>
              </Text>
            </Col>
          </Row>

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <SpaceForm
                afterSubmit={() => {
                  queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
                }}
                key={space?._id?.toString()}
                s={space}
              />
            </Col>
          </Row>

          <Row>
            <Col xs={12} md={8}>
              <Title as="h2">Autorisations</Title>
            </Col>
            <Col xs={12} md={4} style={{ textAlign: "right" }}>
              {/* TODO Create modal to invite a new user */}
              <Button
                className="fr-mb-2w"
                disabled
                onClick={(event) => {
                  event.preventDefault()
                }}
                size="sm"
              >
                Inviter un nouvel utilisateur
              </Button>
            </Col>
          </Row>

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <div className="fr-table" id="table-0-component">
                <div className="fr-table__wrapper">
                  <div className="fr-table__container">
                    <div className="fr-table__content">
                      <table>
                        <thead>
                          <tr>
                            <th>Utilisateur</th>
                            <th>Rôle</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(space.authorisations ?? []).map((authorisation) => (
                            <tr key={authorisation._id}>
                              <td>{authorisation.firstName} {authorisation.lastName}</td>
                              <td>
                                <Select
                                  aria-label="Rôle"
                                  disabledKeys={[]}
                                  onChange={(event) => handleUserRole(authorisation._id, event)}
                                  value={authorisation.role}
                                >
                                  {USER_ROLE.map(({ key, label }) => (
                                    <SelectOption key={key}>{label}</SelectOption>
                                  ))}
                                </Select>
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

          <Row>
            <Col xs={12} md={8}>
              <Title as="h2">Superviseurs</Title>
            </Col>
            <Col xs={12} md={4} style={{ textAlign: "right" }}>
              <Button
                className="fr-my-3w"
                icon="add-line"
                onClick={(event) => {
                  event.preventDefault()
                  setIsOpenSupervisors(true)
                }}
                size="sm"
              >
                Nouveau superviseur
              </Button>
            </Col>
          </Row>

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <div className="fr-table" id="table-0-component">
                <div className="fr-table__wrapper">
                  <div className="fr-table__container">
                    <div className="fr-table__content">
                      <table>
                        <thead>
                          <tr>
                            <th>Etablissement</th>
                            <th>Type</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(space.supervisors ?? []).map((supervisor, supervisorIndex: number) => (
                            <tr key={`${spaceId}-supervisor-${supervisorIndex}`}>
                              <td>{space?.supervisorsStructures?.find((structure) => structure.paysageId === supervisor.paysageId)?.name ?? "Etablissement inconnu"}</td>
                              <td>{SPACE_TYPE.find((type) => type.key === supervisor.type)?.label ?? "Type inconnu"}</td>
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

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <Text>Exports</Text>
              <Answers />
              {/* Afficher les réponses */}
            </Col>
          </Row>
        </>
      )}
    </Container>
  )
}