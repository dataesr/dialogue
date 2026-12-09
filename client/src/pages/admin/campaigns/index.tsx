import {
  Alert,
  Button,
  Modal,
  ModalContent,
  ModalTitle,
  Text,
  Title,
} from "@dataesr/dsfr-plus"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import type { CampaignLight, CampaignValidation } from "../../../../../server/src/types/campaign"
import Loader from "../../../components/loader"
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
      <Title className="fr-my-3w">Campagnes</Title>
      <Button
        className="fr-mb-2w"
        onClick={(event) => {
          event.preventDefault()
          setIsOpen(true)
        }}
      >
        Nouvelle campagne
      </Button>
      {isError && <Alert description="Erreur au chargement des campagnes" variant="error" />}
      {!isError && isLoading && <><Text>Chargement des campagnes</Text><Loader /></>}
      {!isError && !isLoading && (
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
                          <a href={`./campagnes/${campaign._id}`}>{campaign.name}</a>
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
      )}
    </>
  )
}