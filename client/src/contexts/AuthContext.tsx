import { createContext, useEffect, useState } from "react"

export const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState("")

  const decodeAccessToken = (token: string | null): AccessTokenClaims | null => {
    const part = token?.split('.')[1];
    if (!part) return null;
    try {
      const bin = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes)) as AccessTokenClaims;
    } catch {
      return null;
    }
  }

  useEffect(() => {
    // TODO: refetch frequently
    const getData = async () => {
      const response = await fetch("https://compte.dev.dataesr.ovh/api/tokens", {
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        method: "POST",
      })
      const token = await response.json()
      const _user = decodeAccessToken(token.accessToken)
      setUser(_user)
      return
    }
    getData()
  }, [])

  return (
    <AuthContext.Provider value={user}>
      {children}
    </AuthContext.Provider>
  );
}