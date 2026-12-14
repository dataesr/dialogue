import { useQuery } from "@tanstack/react-query"
import { createContext } from "react"

const { VITE_SSO_URL } = import.meta.env

export const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const decodeAccessToken = (token: string | null): AccessTokenClaims | null => {
    const part = token?.split('.')[1]
    if (!part) return null
    try {
      const bin = atob(part.replace(/-/g, '+').replace(/_/g, '/'))
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
      return JSON.parse(new TextDecoder().decode(bytes)) as AccessTokenClaims
    } catch {
      return null
    }
  }

  const { data } = useQuery({
    queryKey: ["me", "tokens"],
    queryFn: async () => {
      const response = await fetch(VITE_SSO_URL, {
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      if (response.ok) {
        const { accessToken } = await response.json()
        const user = decodeAccessToken(accessToken)
        const response2 = await fetch(`/api/admin/users?email=${user.email}`, {
          headers: { "Authorization": `Bearer ${accessToken}` },
        })
        const users = await response2.json()
        // TODO: Rename dialogRole
        let role = "reader"
        // TODO: Set app name "dialogue" in var env
        if (user && user.aud.includes("dialogue") && users.length === 0) {
          role = user?.role === "admin" ? "admin" : role
          await fetch("/api/admin/users", {
            body: JSON.stringify({
              email: user.email,
              firstName: user.firstName,
              lastName: user.lastName,
              role,
            }),
            headers: { "Authorization": `Bearer ${accessToken}`, "Content-Type": "application/json" },
            method: "POST",
          })
        } else {
          role = users?.[0]?.role
        }
        return { accessToken, role, user }
      } else {
        return { accessToken: undefined, role: undefined, user: undefined }
      }
    },
    refetchInterval: 9 * 60 * 1000, // every 9 minutes
  })

  // TODO: Move here the check in the layout
  return (
    <AuthContext.Provider value={data}>
      {children}
    </AuthContext.Provider>
  )
}