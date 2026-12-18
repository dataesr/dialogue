import { Alert, Breadcrumb, Col, Container, Link, Row, Text, Title } from "@dataesr/dsfr-plus"
import { useQuery } from "@tanstack/react-query"
import { useParams } from "react-router-dom"

import { SPACE_TYPE } from "../../../../../../../../../../server/src/commons/types/spaces"
import Loader from "../../../../../../../../components/loader"

const { VITE_PAYSAGE_URL } = import.meta.env

export default function Space() {
  const { campaignId, vintageId, spaceId } = useParams()

  const { data: space, isError, isLoading } = useQuery({
    queryKey: ["campaigns", campaignId, "vintages", vintageId, "spaces", spaceId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${spaceId}`)
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      const _space = await response.json()
      return _space
    }
  })

  return (
    <Container fluid>
      {isError && <Alert description="Erreur au chargement de l'espace" variant="error" />}
      {!isError && isLoading && <><Text>Chargement de l'espace</Text><Loader /></>}
      {!isError && !isLoading && (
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
                {space?.structureName ?? space?.structureId}
              </Link>
            </Col>
          </Row>
        </>
      )}
    </Container>
  )
}