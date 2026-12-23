import {
  Alert,
  Breadcrumb,
  Col,
  Container,
  Link,
  Row,
  Text,
  Title,
} from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useContext } from "react"
import { useParams } from "react-router-dom"

import type { Campaign, CampaignValidation } from "../../../../../../server/src/commons/types/campaigns"
import Loader from "../../../../components/loader"
import { AuthContext } from "../../../../contexts/AuthContext"
import CampaignForm from "../form"
import Vintages from "./vintages"

type CampaignForm = Omit<Campaign, "validation"> & {
  validation: CampaignValidation | ""
}

export default function Campaign() {
  const { dialogRole } = useContext(AuthContext)
  if (dialogRole !== "admin") window.location.replace("/404")

  const { campaignId } = useParams()
  const queryClient = useQueryClient()

  const { data: campaign, isError, isLoading } = useQuery({
    queryKey: ["campaigns", campaignId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/campaigns/${campaignId}`)
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    }
  })

  return (
    <Container fluid>
      {isError && <Alert description="Erreur au chargement de la campagne" variant="error" />}
      {!isError && isLoading && <><Text>Chargement de la campagne</Text><Loader /></>}
      {!isError && !isLoading && campaign && (
        <>
          <Row>
            <Col xs={12} md={12}>
              <Breadcrumb>
                <Link href="/">Campagnes</Link>
                <Link>Campagne {campaign.name}</Link>
              </Breadcrumb>
            </Col>
          </Row>

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <Title className="fr-my-3w">Campagne {campaign.name}</Title>
              <Text className="fr-text-mention--grey" size="xs">
                <i>
                  Dernière modification le {(new Date(campaign.modifiedAt)).toLocaleString("fr-FR").split(" ")[0]} par {campaign?.modifiedBy?.firstName} {campaign?.modifiedBy?.lastName}
                </i>
              </Text>
              <CampaignForm
                afterSubmit={() => {
                  queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId] })
                  queryClient.invalidateQueries({ queryKey: ["campaigns"], exact: true })
                }}
                c={campaign}
                key={campaign?._id?.toString()}
              />
            </Col>
          </Row>

          <Row className="fr-my-5w">
            <Col xs={12} md={12}>
              <Vintages vintages={campaign?.vintages ?? []} />
            </Col>
          </Row>
        </>
      )}
    </Container>
  )
}