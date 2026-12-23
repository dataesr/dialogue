import {
  Button,
  Col,
  Container,
  FastAccess,
  Footer,
  Header,
  Link,
  Logo,
  Nav,
  Row,
  Service,
  Skiplinks,
} from "@dataesr/dsfr-plus"
import { useContext } from "react"
import { Outlet, useLocation } from "react-router-dom"

import { APP_NAME } from "../../../server/src/commons/const"
import { AuthContext } from "../contexts/AuthContext"
import { capitalize } from "../utils/index"

const { VITE_MINISTER_NAME, VITE_VERSION } = import.meta.env

export default function Layout() {
  const { pathname } = useLocation()
  const { dialogRole, user } = useContext(AuthContext)

  return (
    <>
      <Skiplinks
        links={[
          { href: "#menu", label: "Menu" },
          { href: "#content", label: "Contenu" },
          { href: "#footer", label: "Pied de page" },
        ]}
      />
      <Header>
        <Service name={capitalize(APP_NAME)} tagline="#dialogue, l'outil du MESRE pour structurer les échanges et les interactions des acteurs de l'ESR" />
        <Logo text={VITE_MINISTER_NAME} />
        {user && (
          <FastAccess>
            <Button as="a" href="https://compte.dev.dataesr.ovh" target="_blank">
              Bonjour {user.firstName} {user.lastName}
            </Button>
          </FastAccess>
        )}
        <Nav
          id="menu"
          extra={
            <Link current={pathname === "/logs"} href="/logs">
              Logs
            </Link>
          }
        >
          <Link current={pathname === "/"} href="/">
            Accueil
          </Link>
          {/* Can't group the condition into a React.Fragment because of https://github.com/dataesr/dsfr-plus/issues/55 */}
          {(dialogRole === "admin") && <Link current={pathname === "/campagnes"} href="/campagnes">
            Campagnes
          </Link>}
          {(dialogRole === "admin") && <Link current={pathname === "/utilisateurs"} href="/utilisateurs">
            Utilisateurs
          </Link>}
          {(dialogRole === "admin") && <Link current={pathname === "/formulaire"} href="/formulaire">
            Formulaire
          </Link>}
          {(dialogRole === "admin") && <Link current={pathname === "/etablissements"} href="/etablissements">
            Etablissements
          </Link>}
          {(dialogRole === "admin") && <Link current={pathname === "/formulaires"} href="/formulaires">
            Formulaires
          </Link>}
        </Nav>
      </Header>
      <Container as="main" id="content">
        <Row gutters>
          <Col xs="12" md="12">
            <Outlet />
          </Col>
        </Row>
      </Container>
      <Footer brand={VITE_MINISTER_NAME} description="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam in dui mauris. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nullam in dui mauris." id="footer">
        <Link href="#">Plan du site</Link>
        <Link href="#">Accessibilité : non/partiellement/totalement conforme</Link>
        <Link href="#">Mentions légales</Link>
        <Link href="#">Données personnelles</Link>
        <Link href="#">Gestion des cookies</Link>
        <Link href={`https://github.com/dataesr/dialogue/releases/tag/${VITE_VERSION}`} rel="noreferrer noopener external" target="_blank" title={`v${VITE_VERSION} - nouvelle fenêtre`}>
          {`v${VITE_VERSION}`}
        </Link>
      </Footer>
    </>
  )
}