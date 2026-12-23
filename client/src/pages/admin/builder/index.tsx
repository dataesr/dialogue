import { Title } from "@dataesr/dsfr-plus"
import { useContext } from "react"

import { AuthContext } from "../../../contexts/AuthContext"
import SurveyComponent from "./survey-component"

export default function Builder() {
  const { dialogRole } = useContext(AuthContext)
  if (dialogRole !== "admin") window.location.replace("/404")

  return (
    <section>
      <Title className="fr-my-3w">Survey JS Builder</Title>
      <SurveyComponent />
    </section>
  )
}