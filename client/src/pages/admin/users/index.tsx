import { Title } from "@dataesr/dsfr-plus"
import { useQuery } from "@tanstack/react-query"

import type { User } from "../../../../../server/src/commons/types/users"
import Loader from "../../../components/loader"

export default function Users() {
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

  return (
    <>
      <Title className="fr-my-3w">Utilisateurs</Title>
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
                    <th>Statut</th>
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
                        <td>{user?.isActive ? "Actif" : "Inactif"}</td>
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
