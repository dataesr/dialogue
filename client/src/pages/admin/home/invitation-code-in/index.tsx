import { Alert, Button, Callout, Modal, ModalContent, ModalTitle, ModalFooter, TextInput } from "@dataesr/dsfr-plus"
import { useQueryClient } from "@tanstack/react-query"
import type { FormEvent } from "react"
import { useState } from "react"

export default function InvitationCodeIn() {
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const queryClient = useQueryClient()

  const submitCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return
    if (!code.trim()) {
      setError("Veuillez saisir un code d'invitation.")
      return
    }
    setError("")
    setIsSubmitting(true)
    try {
      const response = await fetch("/api/admin/invitation-codes/authorisations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      })
      if (response.status === 404) {
        setError("Ce code d'invitation est invalide ou révoqué.")
        return
      }
      if (response.status === 403) {
        setError("Aucun espace correspondant à votre adresse e-mail et à ce code n'a été trouvé.")
        return
      }
      if (response.status === 409) {
        setError("Plusieurs espaces correspondent à ce code. Veuillez contacter l'administration.")
        return
      }
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      setCode("")
      setIsOpen(false)
      setSuccess(true)
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] })
    } catch (error) {
      console.error("Erreur lors de la validation du code d'invitation", error)
      setError("Impossible de valider le code d'invitation.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Modal isOpen={isOpen} hide={() => setIsOpen(false)}>
        <ModalTitle>Saisie du code d'invitation</ModalTitle>
        <ModalContent>
          <form onSubmit={submitCode}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: "1rem" }}>
              <div style={{ flex: 1 }}>
                <TextInput label="Entrez votre code ci-dessous" value={code} onChange={(event) => setCode(event.target.value)} />
              </div>
              <Button size="sm" type="submit" disabled={isSubmitting}>
                Valider
              </Button>
            </div>
          </form>
        </ModalContent>
        <ModalFooter>{error && <Alert description={error} variant="error" />}</ModalFooter>
      </Modal>
      {success && <Alert description="Code d'invitation validé." variant="success" />}
      <Callout>
        Lorem ipsum dolor, sit amet consectetur adipisicing elit. Blanditiis maxime, omnis, autem praesentium obcaecati vitae nihil quibusdam facere, vero voluptatum repudiandae ipsa ut fuga cum exercitationem commodi dignissimos aperiam? Alias?
        <Button
          size="sm"
          onClick={(event) => {
            event.preventDefault()
            setError("")
            setSuccess(false)
            setIsOpen(true)
          }}
        >
          Rentrer un code d'invitation
        </Button>
      </Callout>
    </>
  )
}
