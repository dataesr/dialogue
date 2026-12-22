import { Alert, Button, Callout, Modal, ModalContent, ModalFooter, ModalTitle, TextInput, useToast } from "@dataesr/dsfr-plus"
import { useQueryClient } from "@tanstack/react-query"
import { type SubmitEvent, useState } from "react"

export default function InvitationCodeIn() {
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()
  const queryClient = useQueryClient()

  let displayToast = (p0: { autoDismissAfter: number, description: string; title: string; type: "error" | "info" | "success" | "warning" }) => { }

  if (toast) {
    displayToast = ({ autoDismissAfter = 0, description, title, type }: { autoDismissAfter?: number, description: string, title: string, type: "error" | "info" | "success" | "warning" }) => {
      toast({
        autoDismissAfter,
        description,
        title,
        type,
      })
    }
  }

  const handleSubmit = async (event: SubmitEvent) => {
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
      displayToast({
        autoDismissAfter: 5000,
        description: "Code d'invitation validé",
        title: "Succès",
        type: "success",
      })
      await queryClient.invalidateQueries({ queryKey: ["campaigns"] })
    } catch (error) {
      displayToast({
        autoDismissAfter: 0,
        description: "Erreur lors de la validation du code d'invitation",
        title: "Erreur",
        type: "error",
      })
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
          <form onSubmit={handleSubmit}>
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
      <Callout>
        Pour rejoindre un espace existant dans le cas où vous avez reçu un code d'invitation
        <br />
        <Button
          size="sm"
          onClick={(event) => {
            event.preventDefault()
            setError("")
            setIsOpen(true)
          }}
        >
          Rejoindre un espace
        </Button>
      </Callout>
    </>
  )
}
