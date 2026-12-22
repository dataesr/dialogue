import { Alert, Breadcrumb, Col, Container, Link, Row, Select, SelectOption, Text, Title, useToast } from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useParams } from "react-router-dom"

import { SPACE_TYPE } from "../../../../../../../../../../server/src/commons/types/spaces"
import { type UserRole, USER_ROLE } from "../../../../../../../../../../server/src/commons/types/users"
import Loader from "../../../../../../../../components/loader"
import Answers from "../../answers/index"

const { VITE_PAYSAGE_URL } = import.meta.env

export default function Space() {
  const { campaignId, vintageId, spaceId } = useParams()
  const { toast } = useToast()
  const queryClient = useQueryClient()

  let displayToast = (p0: { autoDismissAfter: number, description: string, title: string, type: "error" | "info" | "success" | "warning" }) => {}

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

  const setUserRole = async (authorisationId: string, role: UserRole) => {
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

  return (
    <Container fluid>
      {isError && <Alert description="Erreur au chargement de l'espace" variant="error" />}
      {!isError && isLoading && <><Text>Chargement de l'espace</Text><Loader /></>}
      {!isError && !isLoading && space && (
        <>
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
              <Link href={`${VITE_PAYSAGE_URL}/structures/${space.structureId}/presentation`} target="_blank">
                Etablissement: {space?.structureName ?? space?.structureId}
              </Link>
              <div>Type d'espace: {SPACE_TYPE.find((type) => type.key === space.type)?.label ?? "Type d'espace inconnu"}</div>
              <div>Date de fermeture: {space?.closedAt ? ((new Date(space.closedAt)).toLocaleString("fr-FR").split(" ")[0]) : ""}</div>
            </Col>
          </Row>

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <Text>Autorisations</Text>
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
                                  onChange={(event) => setUserRole(authorisation._id, event)}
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

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <Text>Superviseurs</Text>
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
                              <td>{space.supervisorsStructures.find((structure) => structure._id === supervisor.structureId)?.name ?? "Etablissement inconnu"}</td>
                              <td>{supervisor.type}</td>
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