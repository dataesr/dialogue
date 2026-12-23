import { Alert, Breadcrumb, Col, Container, Link, Row, Text, Title } from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useContext } from "react"
import { useParams } from "react-router-dom"

import Loader from "../../../../../../components/loader"
import { AuthContext } from "../../../../../../contexts/AuthContext"
import VintageForm from "../form"
import Forms from "./forms"
import InvitationCodes from "./invitation-codes"
import Spaces from "./spaces"

export default function Vintage() {
  const { dialogRole } = useContext(AuthContext)
  if (dialogRole !== "admin") window.location.replace("/404")

  const { campaignId, vintageId } = useParams()
  const queryClient = useQueryClient()

  const { data: vintage, isError, isLoading } = useQuery({
    queryKey: ["campaigns", campaignId, "vintages", vintageId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}`)
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    }
  })

  return (
    <Container fluid>
      {isError && <Alert description="Erreur au chargement du millésime" variant="error" />}
      {!isError && isLoading && <><Text>Chargement du millésime</Text><Loader /></>}
      {!isError && !isLoading && vintage && (
        <>
          <Row>
            <Col xs={12} md={12}>
              <Breadcrumb>
                <Link href="/">Campagnes</Link>
                <Link href={`/campagnes/${campaignId}`}>Campagne {vintage?.campaignName}</Link>
                <Link>Millésime {vintage?.name}</Link>
              </Breadcrumb>
            </Col>
          </Row>

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <Title className="fr-my-3w">Millésime {vintage?.name}</Title>
              <Text className="fr-text-mention--grey" size="xs">
                <i>
                  Dernière modification le {(new Date(vintage.modifiedAt)).toLocaleString("fr-FR").split(" ")[0]} par {vintage?.modifiedBy?.firstName} {vintage?.modifiedBy?.lastName}
                </i>
              </Text>
              <VintageForm
                afterSubmit={() => {
                  queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
                }}
                key={vintage?._id?.toString()}
                v={vintage}
              />
            </Col>
          </Row>

          <Row className="fr-my-5w">
            <Col xs={12} md={12}>
              <Forms forms={vintage?.forms ?? []} />
            </Col>
          </Row>

          <Row className="fr-my-5w">
            <Col xs={12} md={12}>
              <Title as="h2">Codes d'invitation</Title>
              <InvitationCodes codes={vintage?.codes ?? []} />
            </Col>
          </Row>

          <Row className="fr-my-5w">
            <Col xs={12} md={12}>
              <Spaces spaces={vintage?.spaces ?? []} />
            </Col>
          </Row>
        </>
      )}
    </Container>
  )
}
