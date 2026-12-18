import { Alert, Container, Col, Row, Text, Title, Link } from "@dataesr/dsfr-plus"
import { useQuery } from "@tanstack/react-query"

import type { CampaignLight } from "../../../../../server/src/commons/types/campaigns"
import Loader from "../../../components/loader"
import InvitationCodeIn from "./invitation-code-in"

const CAMPAIGN_VALIDATIONS = [
  { key: "", value: "" },
  { key: "none", label: "Sans validation" },
  { key: "declarative", label: "Validation déclarative" },
  { key: "locking", label: "Validation bloquante" },
]

export default function Home() {
  const {
    data: campaigns,
    isError,
    isLoading,
  } = useQuery<CampaignLight[]>({
    queryKey: ["campaigns"],
    queryFn: async () => {
      const response = await fetch("/api/admin/campaigns")
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    },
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
        ((campaigns ?? []).length === 0 ? (
          <div>Vous n'avez pas de campagne en cours</div>
        ) : (
          <div className="fr-table" id="table-0-component">
            <div className="fr-table__wrapper">
              <div className="fr-table__container">
                <div className="fr-table__content">
                  <table>
                    <thead>
                      <tr>
                        <th>Nom</th>
                        <th>Nom court</th>
                        <th>Accroche</th>
                        <th>Mode de validation</th>
                        <th>Millésimes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(campaigns ?? []).map((campaign: CampaignLight) => (
                        <tr key={campaign._id.toString()}>
                          <td>
                            <Link href={`./campagnes/${campaign._id}`}>{campaign.name}</Link>
                          </td>
                          <td>{campaign?.shortName}</td>
                          <td>{campaign?.tagline}</td>
                          <td>{CAMPAIGN_VALIDATIONS.find((item) => item.key === campaign.validation)?.label ?? "Mode de validation inconnu"}</td>
                          <td>{campaign?.numberOfVintages}</td>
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
