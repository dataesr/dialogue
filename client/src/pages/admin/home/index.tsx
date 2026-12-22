import { Alert, Col, Container, Row, Text, Title } from "@dataesr/dsfr-plus"
import { useQuery } from "@tanstack/react-query"
import cn from "classnames"

import type { CampaignLight } from "../../../../../server/src/commons/types/campaigns"
import { SPACE_TYPE } from "../../../../../server/src/commons/types/spaces"
import { USER_ROLE } from "../../../../../server/src/commons/types/users"
import Loader from "../../../components/loader"
import InvitationCodeIn from "./invitation-code-in"

export default function Home() {
  const {
    data: authorisations,
    isError,
    isLoading,
  } = useQuery<CampaignLight[]>({
    queryKey: ["campaigns"],
    queryFn: async () => {
      const response = await fetch("/api/admin/me/campaigns")
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      let auths = await response.json()
      auths = auths.map((authorisation) => {
        const closedAt = authorisation?.space?.closedAt ?? authorisation?.space?.vintage?.closesAt
        const now = (new Date())
        now.setHours(0,0,0,0)
        return {
          ...authorisation,
          closedAt,
          status: new Date(closedAt) <= now ? "past" : "active",
        }
      })
      return auths
    }
  })

  return (
    <Container fluid>
      <Row className="fr-mt-3w">
        <Col>
          <InvitationCodeIn />
        </Col>
      </Row>
      <Row>
        <Col xs={12} md={8}>
          <Title as="h2" className="fr-my-3w">
            Mes campagnes en cours
          </Title>
        </Col>
      </Row>
      {isError && <Alert description="Erreur au chargement des campagnes" variant="error" />}
      {!isError && isLoading && (
        <>
          <Text>Chargement des campagnes</Text>
          <Loader />
        </>
      )}
      {!isError &&
        !isLoading &&
        ((authorisations ?? []).length === 0 ? (
          <div>Vous n'avez pas de campagne en cours</div>
        ) : (
          <div className="fr-table" id="table-0-component">
            <div className="fr-table__wrapper">
              <div className="fr-table__container">
                <div className="fr-table__content">
                  <table>
                    <thead>
                      <tr>
                        <th>Campagne - Nom</th>
                        <th>Campagne - Tagline</th>
                        <th>Millésime</th>
                        <th>Type d'espace</th>
                        <th>Rôle</th>
                        <th>Fermeture</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(authorisations ?? []).map((authorisation) => (
                        <tr key={authorisation._id.toString()} className={cn({ "row-disable": authorisation?.status !== "active" })}>
                          <td>{authorisation?.space?.vintage?.campaign?.name} ({authorisation?.space?.vintage?.campaign?.shortName})</td>
                          <td>{authorisation?.space?.vintage?.campaign?.tagline}</td>
                          <td>{authorisation?.space?.vintage?.name}</td>
                          <td>{SPACE_TYPE.find((type) => type.key === authorisation?.space?.type)?.label ?? "Type d'espace inconnu"}</td>
                          <td>{USER_ROLE.find((role) => role.key === authorisation.role)?.label ?? "Rôle inconnu"}</td>
                          <td>{new Date(authorisation?.space?.closedAt ?? authorisation?.space?.vintage?.closesAt).toLocaleString("fr-FR").split(" ")[0]}</td>
                          <td>{authorisation?.status === "active" ? "En cours" : "Passé"}</td>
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
