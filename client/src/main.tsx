import { DSFRConfig, ToastContextProvider } from "@dataesr/dsfr-plus";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { type ReactNode, StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter, Link } from "react-router-dom"

import { AuthProvider } from "./contexts/AuthContext.tsx"
import Router from "./router.tsx"

import "./styles.scss"

const queryClient = new QueryClient()

type RouterLinkProps = {
  children?: ReactNode
  href: string
  replace?: boolean
  target?: "_blank" | "_parent" | "_self" | "_top"
}

// eslint-disable-next-line react-refresh/only-export-components
const RouterLink = ({ href, replace, target, ...props }: RouterLinkProps) => {
  if (target === "_blank") return <a href={href} target={target} {...props} />
  return <Link to={href} replace={replace} {...props} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <DSFRConfig
            extendOptionalFieldsLabelsWith={null}
            routerComponent={RouterLink}
          >
            <ToastContextProvider>
              <Router />
            </ToastContextProvider>
          </DSFRConfig>
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>
)
