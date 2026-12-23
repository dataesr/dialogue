import {
  Alert,
  Button,
  ButtonGroup,
  Link,
  Text,
  Title,
} from "@dataesr/dsfr-plus"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useContext, useState } from "react"

import { STRUCTURES_PER_PAGE } from "../../../../../server/src/commons/const"
import type { Structure } from "../../../../../server/src/commons/types/structures"
import Loader from "../../../components/loader"
import { AuthContext } from "../../../contexts/AuthContext"

const { VITE_PAYSAGE_URL } = import.meta.env

export default function Structures() {
  const { dialogRole } = useContext(AuthContext)
  if (dialogRole !== "admin") window.location.replace("/404")

  const [limit] = useState(STRUCTURES_PER_PAGE)
  const [skip, setSkip] = useState(0)
  const [structures, setStructures] = useState([])

  const { isError, isLoading } = useQuery<Structure[]>({
    placeholderData: keepPreviousData,
    queryKey: ["structures", limit, skip],
    queryFn: async () => {
      const response = await fetch(`/api/admin/structures?limit=${limit}&skip=${skip}`)
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      const _structures = await response.json()
      setStructures(structures.concat(_structures))
      return []
    }
  })

  return (
    <>
      <Title className="fr-my-3w">Etablissements</Title>
      {isError && <Alert description="Erreur au chargement des établissements" variant="error" />}
      {!isError && isLoading && <><Text>Chargement des établissements</Text><Loader /></>}
      {!isError && !isLoading && (
        <>
          <div className="fr-table" id="table-0-component">
            <div className="fr-table__wrapper">
              <div className="fr-table__container">
                <div className="fr-table__content">
                  <table>
                    <thead>
                      <tr>
                        <th>Nom</th>
                        <th>Nom court</th>
                        <th>Domaines</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(structures ?? []).map((structure: Structure) => (
                        <tr key={structure._id.toString()}>
                          <td>
                            <Link href={`${VITE_PAYSAGE_URL}/structures/${structure.paysageId}/presentation`} target="_blank">{structure.name}</Link>
                          </td>
                          <td>{structure?.shortName}</td>
                          <td>{structure?.domains.join()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
          <ButtonGroup align="center" isInlineFrom="sm" size="sm">
            <Button onClick={() => setSkip(skip + limit)}>Voir plus</Button>
          </ButtonGroup>
        </>
      )}
    </>
  )
}