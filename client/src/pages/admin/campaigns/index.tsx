import {
  Alert,
  Button,
  Col,
  Link,
  Modal,
  ModalContent,
  ModalTitle,
  Row,
  Text,
  Title,
} from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useContext, useState } from "react"

import type { CampaignLight, CampaignValidation } from "../../../../../server/src/commons/types/campaigns"
import Loader from "../../../components/loader"
import { AuthContext } from "../../../contexts/AuthContext"
import CampaignForm from "./form"

const CAMPAIGN_VALIDATIONS = [
  { key: "", value: "", },
  { key: "none", label: "Sans validation" },
  { key: "declarative", label: "Validation déclarative" },
  { key: "locking", label: "Validation bloquante" },
]

type CampaignForm = Omit<CampaignLight, "validation"> & {
  validation: CampaignValidation | ""
}

export default function Campaigns() {
  const { dialogRole } = useContext(AuthContext)
  if (dialogRole !== "admin") window.location.replace("/404")

  const [isOpen, setIsOpen] = useState<boolean>(false)
  const queryClient = useQueryClient()

  const { data: campaigns, isError, isLoading } = useQuery<CampaignLight[]>({
    queryKey: ["campaigns"],
    queryFn: async () => {
      const response = await fetch("/api/admin/campaigns")
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    }
  })

  return (
    <>
      <Modal isOpen={isOpen} hide={() => setIsOpen(false)}>
        <ModalTitle>Créer une campagne</ModalTitle>
        <ModalContent>
          <CampaignForm
            afterSubmit={() => {
              queryClient.invalidateQueries({ queryKey: ["campaigns"] })
              setIsOpen(false)
            }}
          />
        </ModalContent>
      </Modal>
      <Row>
        <Col xs={12} md={8}>
          <Title as="h2" className="fr-my-3w">
            Campagnes
          </Title>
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
            Nouvelle campagne
          </Button>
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
                            <Link href={`./${campaign._id}`}>{campaign.name}</Link>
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
    </>
  )
}