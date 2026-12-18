import { Alert, Breadcrumb, Col, Container, Link, Row, Text, Title } from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useParams } from "react-router-dom"

import type { Form } from "../../../../../../../../server/src/commons/types/forms"
import type { VintageWithForms } from "../../../../../../../../server/src/commons/types/vintages"
import Loader from "../../../../../../components/loader"
import VintageForm from "../form"
import Forms from "./forms"
import type { InvitationCodeDisplay } from "./invitation-codes"
import InvitationCodes from "./invitation-codes"
import Spaces from "./spaces"

type FormListItem = Omit<Form, "_id"> & { _id: string }
type VintageData = Omit<VintageWithForms, "codes" | "forms"> & {
  codes?: InvitationCodeDisplay[]
  forms: FormListItem[]
}
type VintageResponse = Omit<VintageData, "codes"> & {
  codes?: (Omit<InvitationCodeDisplay, "closedAt"> & { closedAt: Date | null })[]
}

export default function Vintage() {
  const { campaignId, vintageId } = useParams()
  const queryClient = useQueryClient()

  const { data: vintage, isError, isLoading } = useQuery({
    queryKey: ["campaigns", campaignId, "vintages", vintageId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}`)
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      const _vintage: VintageResponse = await response.json()
      return _vintage
    }
  })

  return (
    <Container fluid>
      {isError && <Alert description="Erreur au chargement du millésime" variant="error" />}
      {!isError && isLoading && <><Text>Chargement du millésime</Text><Loader /></>}
      {!isError && !isLoading && (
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
                  Dernière modification le {(new Date(vintage.modifiedAt)).toLocaleString("fr-FR").split(" ")[0]} par {vintage?.modifiedBy}
                </i>
              </Text>
              <VintageForm
                afterSubmit={() => {
                  queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] })
                }}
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
