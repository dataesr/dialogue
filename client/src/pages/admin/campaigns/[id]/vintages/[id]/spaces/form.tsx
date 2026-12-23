import {
  Alert,
  Button,
  ButtonGroup,
  Select,
  SelectOption,
  Text,
  TextInput,
} from "@dataesr/dsfr-plus"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useParams } from "react-router-dom"

import { SPACE_TYPE, type SpaceNew, type SpaceType } from "../../../../../../../../../server/src/commons/types/spaces"
import type { Structure } from "../../../../../../../../../server/src/commons/types/structures"
import Loader from "../../../../../../../components/loader"
import SearchableSelect from "../../../../../../../components/select"

type SpaceForm = Omit<SpaceNew, 'closedAt' | 'vintageId'> & {
  closedAt: string
  vintageId: string
}

export default function SpaceForm({ afterSubmit = () => { }, s }: { afterSubmit?: () => void, s?: SpaceForm }) {
  const { campaignId, spaceId, vintageId } = useParams()
  const defaultSpace: SpaceForm = { closedAt: "", supervisors: [], structureId: "", type: "respondent", vintageId: vintageId ?? "" }
  const [errors, setErrors] = useState<{ [key: string]: unknown }>({})
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [space, setSpace] = useState<SpaceForm>(s ?? defaultSpace)
  const [structureQuery, setStructureQuery] = useState<string>("")

  const resetForm = () => {
    if (!s) setSpace(defaultSpace)
    setErrors({})
    setShowErrors(false)
    setStructureQuery("")
  }

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const errorsTmp: { structureId?: string } = {}
    if (!space?.structureId) errorsTmp.structureId = "Une structure est requise !"
    if (Object.keys(errorsTmp).length > 0) {
      setErrors(errorsTmp)
      setShowErrors(true)
      return
    }
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces${s ? "/" + s._id : ""}`, {
      body: JSON.stringify(space),
      headers: { "Content-Type": "application/json" },
      method: s ? "PATCH" : "POST",
    })
    resetForm()
    afterSubmit()
  }

  const { data: structures, isError, isLoading } = useQuery({
    placeholderData: keepPreviousData,
    queryKey: ["structures", structureQuery],
    queryFn: async () => {
      const response = await fetch(`/api/admin/structures?limit=10&query=${structureQuery}&skip=0`)
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    }
  })

  const handleStructureChange = (structureId?: string) => {
    if (structureId) setSpace({ ...space, structureId })
  }

  const handleDelete = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    event.preventDefault()
    if (!s) return
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${spaceId}`, {
      headers: { "Content-Type": "application/json" },
      method: "DELETE",
    })
    window.location.replace(`/campagnes/${campaignId}/millesimes/${vintageId}`)
    afterSubmit()
  }

  return (
    <>
      {isError && <Alert description="Erreur au chargement des structures" variant="error" />}
      {!isError && isLoading && <><Text>Chargement des structures</Text><Loader /></>}
      {!isError && !isLoading && (
        <form onSubmit={handleSubmit}>
          <Select
            aria-label="Type d'espace"
            isRequired
            label="Type d'espace"
            message={(showErrors && errors?.type) ? <>{errors.type}</> : null}
            messageType={(showErrors && errors?.type) ? "error" : null}
            onChange={(event) => setSpace({ ...space, type: event as SpaceType })}
            value={space.type}
          >
            {SPACE_TYPE.map(({ key, label }) => <SelectOption key={key}>{label}</SelectOption>)}
          </Select>
          <SearchableSelect
            aria-label="Rechercher un établissement par identifiant, nom ou acronyme..."
            fullWidth
            icon="search-line"
            label={space?.structureId ? <>{space.structureId}</> : <>Établissement <span className="fr-badge fr-badge--sm fr-ml-1v">{structures.length}</span></>}
            size="sm"
          >
            <SearchableSelect.Search
              onChange={(e) => { e.preventDefault(); setStructureQuery(e.target.value) }}
              placeholder="Rechercher un établissement par identifiant, nom ou acronyme..."
              value={structureQuery}
            />
            <SearchableSelect.Content maxHeight="300px">
              {(structures as Structure[])
                .map((structure) => (
                  <SearchableSelect.Option
                    key={structure._id.toString()}
                    onClick={() => handleStructureChange(structure.paysageId)}
                    value={structure._id.toString()}
                  >
                    {structure.name} {structure?.shortName && ` (${structure.shortName})`}
                  </SearchableSelect.Option>
                ))}
              {(structures as Structure[])
                .length === 0 && (
                  <SearchableSelect.Empty>Aucun établissement trouvé</SearchableSelect.Empty>
                )}
            </SearchableSelect.Content>
          </SearchableSelect>
          <TextInput
            label="Date de fermeture"
            onChange={(event) => { event.preventDefault(); setSpace({ ...space, closedAt: event.target.value }) }}
            type="date"
            value={(space?.closedAt ?? "")}
          />
          <ButtonGroup align="right" isInlineFrom="sm" size="sm">
            <Button type="submit">Valider</Button>
            {s && <Button color="error" icon="delete-bin-line" onClick={handleDelete} title="Supprimer" />}
          </ButtonGroup>
        </form>
      )}
    </>
  )
}