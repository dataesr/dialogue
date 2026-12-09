import { useContext, useEffect } from "react"
import { Route, Routes } from "react-router-dom"

import Loader from "./components/loader"
import { AuthContext } from "./contexts/AuthContext.tsx"
import Layout from "./layout"
import Login from "./pages/admin/login"
import Logs from "./pages/admin/audit-logs"
import Builder from "./pages/admin/builder"
import Campaigns from "./pages/admin/campaigns"
import Campaign from "./pages/admin/campaigns/[id]"
import Vintage from "./pages/admin/campaigns/[id]/vintages/[id]"
import Structures from "./pages/admin/structures"
import Users from "./pages/admin/users"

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
    !context
      ? <Loader />
      : <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Campaigns />} />
          <Route path="/campagnes/:campaignId" element={<Campaign />} />
          <Route path="/campagnes/:campaignId/millesimes/:vintageId" element={<Vintage />} />
          <Route path="/etablissements" element={<Structures />} />
          <Route path="/formulaire" element={<Builder />} />
          <Route path="/login" element={<Login />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/utilisateurs" element={<Users />} />
        </Route>
      </Routes>
  )
}
