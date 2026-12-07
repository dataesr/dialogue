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
        const token = await response.json()
        return { accessToken: token.accessToken, user: decodeAccessToken(token.accessToken) }
      } else {
        return { accessToken: undefined, user: undefined }
      }
    },
    refetchInterval: 9 * 60 * 1000, // every 9 minutes
  })

  return (
    <AuthContext.Provider value={data}>
      {children}
    </AuthContext.Provider>
  )
}