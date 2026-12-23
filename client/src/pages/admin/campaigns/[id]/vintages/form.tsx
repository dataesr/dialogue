import { Alert, Button, ButtonGroup, Checkbox, Col, Container, Row, Select, SelectOption, TextInput } from "@dataesr/dsfr-plus"
import { useState } from "react"
import { useParams } from "react-router-dom"

import type { Vintage, VintageNew, VintageStatus } from "../../../../../../../server/src/commons/types/vintages"

const VINTAGE_STATUS = [
  { key: "draft", label: "Brouillon" },
  { key: "test", label: "En test" },
  { key: "published", label: "Publiée" },
  { key: "closed", label: "Fermée" },
  { key: "archived", label: "Archivée" },
]

const VINTAGE_STATUS_DISABLED = {
  draft: ["closed", "archived"],
  test: ["closed", "archived"],
  published: ["draft", "test", "archived"],
  closed: ["draft", "test"],
  archived: ["draft", "test", "published"],
}

type VintageForm = Omit<VintageNew, "campaignId" | "closedAt" | "openedAt"> & {
  closedAt: string
  openedAt: string
  skipCodes?: boolean
}

export default function VintageForm({ afterSubmit = () => {}, v }: { afterSubmit?: () => void; v?: Omit<Vintage, "forms"> }) {
  const { campaignId } = useParams()
  const defaultVintage: VintageForm = {
    closedAt: new Date().toISOString().slice(0, 16),
    name: "",
    openedAt: new Date().toISOString().slice(0, 16),
    skipCodes: false,
    status: "draft",
  }
  const [errors, setErrors] = useState<{ [key: string]: unknown }>({})
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [submitError, setSubmitError] = useState(false)
  const [vintage, setVintage] = useState<VintageForm>(
    v
      ? {
          closedAt: v.closedAt?.toString() ?? defaultVintage.closedAt,
          name: v.name,
          openedAt: v.openedAt?.toString() ?? defaultVintage.openedAt,
          status: v.status,
        }
      : defaultVintage,
  )

  const resetForm = () => {
    if (!v) setVintage(defaultVintage)
    setErrors({})
    setShowErrors(false)
  }

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const errorsTmp: { name?: string } = {}
    if (!vintage?.name) errorsTmp.name = "Un nom est requis !"
    if (vintage.name && vintage.name.length < 2) errorsTmp.name = "Le nom doit avoir 2 caractères ou plus"
    if (vintage.name && vintage.name.length > 255) errorsTmp.name = "Le nom doit avoir strictement moins de 256 caractères"
    if (Object.keys(errorsTmp).length > 0) {
      setErrors(errorsTmp)
      setShowErrors(true)
      return
    }
    setSubmitError(false)
    try {
      const payload = Object.fromEntries(Object.entries(vintage).filter(([key]) => key !== "skipCodes"))
      const url = new URL(`/api/admin/campaigns/${campaignId}/vintages${v ? "/" + v._id : ""}`, window.location.origin)
      if (!v && vintage.skipCodes) {
        url.searchParams.append("skipCodes", "true")
      }
      const response = await fetch(url.toString(), {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: v ? "PATCH" : "POST",
      })
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
    } catch (error) {
      console.error("Erreur lors de l'enregistrement du millésime", error)
      setSubmitError(true)
      return
    }
    resetForm()
    afterSubmit()
  }

  const handleDelete = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    event.preventDefault()
    if (!v) return
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${v._id}`, {
      headers: { "Content-Type": "application/json" },
      method: "DELETE",
    })
    window.location.replace(`/campagnes/${campaignId}`)
    afterSubmit()
  }

  return (
    <Container fluid>
      {submitError && <Alert description="Impossible d'enregistrer le millésime." variant="error" />}
      <form onSubmit={handleSubmit}>
        <Row gutters verticalAlign="bottom">
          <Col xs={12} md={12}>
            <TextInput
              hint="2 à 255 caractères"
              label="Nom"
              message={showErrors && errors?.name ? <>{errors.name}</> : null}
              messageType={showErrors && errors?.name ? "error" : null}
              onChange={(event) => {
                event.preventDefault()
                setVintage({ ...vintage, name: event.target.value })
              }}
              required
              value={vintage.name}
            />
          </Col>
          <Col xs={12} md={12}>
            <Select
              aria-label="Statut"
              disabledKeys={VINTAGE_STATUS_DISABLED?.[vintage.status] ?? []}
              isRequired
              label="Statut"
              message={showErrors && errors?.status ? <>{errors.status}</> : null}
              messageType={showErrors && errors?.status ? "error" : null}
              onChange={(event) => setVintage({ ...vintage, status: event as VintageStatus })}
              value={vintage.status}
            >
              {VINTAGE_STATUS.map(({ key, label }) => (
                <SelectOption key={key}>{label}</SelectOption>
              ))}
            </Select>
          </Col>
          <Col xs={12} md={6}>
            <TextInput
              label="Ouverture"
              onChange={(event) => {
                event.preventDefault()
                setVintage({ ...vintage, openedAt: event.target.value })
              }}
              type="date"
              value={(vintage?.openedAt ?? new Date())?.toString() ?? ""}
            />
          </Col>
          <Col xs={12} md={6}>
            <TextInput
              label="Fermeture"
              onChange={(event) => {
                event.preventDefault()
                setVintage({ ...vintage, closedAt: event.target.value })
              }}
              type="date"
              value={(vintage?.closedAt ?? new Date())?.toString() ?? ""}
            />
          </Col>
          {!v && (
            <Col xs={12} md={12}>
              <Checkbox label="Ne pas générer les codes d'invitation" onChange={(e) => setVintage({ ...vintage, skipCodes: e.target.checked })} checked={vintage.skipCodes} />
            </Col>
          )}
          <Col>
            <ButtonGroup align="right" isInlineFrom="sm" size="sm">
              <Button type="submit">Valider</Button>
              {v && <Button color="error" icon="delete-bin-line" onClick={handleDelete} title="Supprimer" />}
            </ButtonGroup>
          </Col>
        </Row>
      </form>
    </Container>
  )
}
