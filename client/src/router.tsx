import { useContext, useEffect } from "react"
import { Route, Routes } from "react-router-dom"

import { AuthContext } from "./contexts/AuthContext.tsx"
import Layout from "./layout/index.tsx"
import Logs from "./pages/admin/audit-logs/index.tsx"
import Builder from "./pages/admin/builder/index.tsx"
import Campaign from "./pages/admin/campaigns/[id]/index.tsx"
import Vintage from "./pages/admin/campaigns/[id]/vintages/[id]"
import Campaigns from "./pages/admin/campaigns/index.tsx"
import Structures from "./pages/admin/structures/index.tsx"
import Users from "./pages/admin/users/index.tsx"

export default function Router() {
  const context = useContext(AuthContext)

  useEffect(() => {
    const { fetch: originalFetch } = window
    if (window && context && context.accessToken) {
      window.fetch = async (...args: Parameters<typeof originalFetch>) => {
        const [url, config] = args
        const conf = {
          ...config,
          headers: {
            ...(config?.headers ?? {}),
            "Authorization": `Bearer ${context.accessToken}`,
          }
        }
        return originalFetch(url, conf)
      }
    }
  }, [context])

  return (
    (!context || !context.accessToken)
      ? <div>Loading...</div>
      : <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Campaigns />} />
          <Route path="/campagnes/:campaignId" element={<Campaign />} />
          <Route path="/campagnes/:campaignId/millesimes/:vintageId" element={<Vintage />} />
          <Route path="/etablissements" element={<Structures />} />
          <Route path="/formulaire" element={<Builder />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/utilisateurs" element={<Users />} />
        </Route>
      </Routes>
  )
}
