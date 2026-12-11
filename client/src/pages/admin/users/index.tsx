import { Button, ButtonGroup, Modal, ModalContent, ModalTitle, TextInput, Title } from "@dataesr/dsfr-plus"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"

import type { User, UserNew } from "../../../../../server/src/types/user"
import Loader from "../../../components/loader"

export default function Users() {
  const [isOpen, setIsOpen] = useState<boolean>(false)
  const [userForm, setUserForm] = useState<UserNew>({ firstName: "", lastName: "", email: "" })
  const queryClient = useQueryClient()

  const {
    data: users,
    isError,
    isLoading,
  } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await fetch("/api/admin/users")
      if (!response.ok) {
        throw new Error("Impossible de charger les utilisateurs.")
      }
      return response.json()
    },
  })

  // TODO useQuery instead of useMutation
  const addUser = useMutation({
    mutationFn: async (user: UserNew) => {
      const response = await fetch("/api/admin/users", {
        body: JSON.stringify(user),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      if (!response.ok) {
        throw new Error("Impossible d'ajouter l'utilisateur.")
      }
      return response.json()
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["users"] })
      setUserForm({ firstName: "", lastName: "", email: "" })
      setIsOpen(false)
    },
  })

  const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    addUser.mutate(userForm)
  }

  return (
    <>
      <Modal isOpen={isOpen} hide={() => setIsOpen(false)}>
        <ModalTitle>Ajout d'un utilisateur</ModalTitle>
        <ModalContent>
          <form onSubmit={handleSubmit}>
            <TextInput label="Prénom" value={userForm.firstName} onChange={(event) => setUserForm({ ...userForm, firstName: event.target.value })} required />
            <TextInput label="Nom" value={userForm.lastName} onChange={(event) => setUserForm({ ...userForm, lastName: event.target.value })} required />
            <TextInput label="Email" value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} type="email" required />
            {addUser.isError && <p role="alert">{addUser.error.message}</p>}
            <ButtonGroup isInlineFrom="xs" align="right">
              <Button type="submit" disabled={addUser.isPending}>
                Ajouter
              </Button>
            </ButtonGroup>
          </form>
        </ModalContent>
      </Modal>
      <Title className="fr-my-3w">Utilisateurs</Title>
      <Button
        className="fr-mb-2w"
        onClick={(event) => {
          event.preventDefault()
          setIsOpen(true)
        }}
      >
        Nouvel utilisateur
      </Button>
      <div className="fr-table" id="table-0-component">
        <div className="fr-table__wrapper">
          <div className="fr-table__container">
            <div className="fr-table__content">
              <table>
                <thead>
                  <tr>
                    <th>Prénom</th>
                    <th>Nom</th>
                    <th>Email</th>
                    <th>Rôle</th>
                  </tr>
                </thead>
                <tbody>
                  {isError && (
                    <tr>
                      <td role="alert">Impossible de charger les utilisateurs.</td>
                    </tr>
                  )}
                  {isLoading && (
                    <tr>
                      <td>
                        <Loader />
                      </td>
                    </tr>
                  )}
                  {!isLoading &&
                    users &&
                    users.length > 0 &&
                    users.map((user: User) => (
                      <tr key={user._id.toString()}>
                        <td>{user?.firstName}</td>
                        <td>{user?.lastName}</td>
                        <td>{user?.email}</td>
                        <td>{user?.role}</td>
                      </tr>
                    ))}
                  {!isLoading && users?.length === 0 && (
                    <tr>
                      <td>No users</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
