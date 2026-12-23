import { Alert, Button, ButtonGroup, Tag, TagGroup, TextArea, TextInput } from "@dataesr/dsfr-plus"
import { useState } from "react"

import type { FormNew } from "../../../../../server/src/commons/types/forms"

export default function FormEditor({ afterSubmit }: { afterSubmit: () => void }) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [tagsInput, setTagsInput] = useState("")
  const [formJson, setFormJson] = useState("")

  const [errors, setErrors] = useState<{ name?: string; form?: string }>({})
  const [submitError, setSubmitError] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)

  // Clean tags
  const tags = tagsInput.split(",").map((tag) => tag.trim()).filter((tag) => !!tag)

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: { name?: string; form?: string } = {}
    const trimmedName = name.trim()
    if (trimmedName.length < 2 || trimmedName.length > 255) nextErrors.name = "Le nom doit contenir entre 2 et 255 caractères."
    let form: unknown
    try {
      form = JSON.parse(formJson)
    } catch {
      nextErrors.form = "Saisissez un JSON valide."
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const payload: FormNew = { name: trimmedName, description, tags, form }
    setSubmitError(false)
    setIsSubmitting(true)
    try {
      const response = await fetch("/api/admin/forms", {
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      afterSubmit()
    } catch {
      setSubmitError(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <TextInput hint="2 à 255 caractères" label="Nom" message={errors.name} messageType={errors.name ? "error" : null} onChange={(event) => setName(event.target.value)} required value={name} />
      <TextArea label="Description" onChange={(event) => setDescription(event.target.value)} value={description} />
      <TextInput hint="Séparez les tags par des virgules" label="Tags" onChange={(event) => setTagsInput(event.target.value)} value={tagsInput} />
      {tags.length > 0 && (
        <TagGroup>
          {tags.map((tag, index) => (
            <Tag key={`${tag}-${index}`}>{tag}</Tag>
          ))}
        </TagGroup>
      )}
      <TextArea
        hint="Saisissez le contenu du formulaire au format JSON."
        label="Formulaire JSON"
        message={errors.form}
        messageType={errors.form ? "error" : null}
        onChange={(event) => setFormJson(event.target.value)}
        required
        rows={8}
        value={formJson}
      />
      {submitError && <Alert description="Erreur lors de la création du formulaire." variant="error" />}
      <ButtonGroup align="right" isInlineFrom="sm" size="sm">
        <Button disabled={isSubmitting} type="submit">
          Valider
        </Button>
      </ButtonGroup>
    </form>
  )
}
