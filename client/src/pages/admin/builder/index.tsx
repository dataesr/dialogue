import { Title } from "@dataesr/dsfr-plus"

import SurveyComponent from "./survey-component"

export default function Builder() {
  return (
    <>
      <Title className="fr-my-3w">Survey JS Builder</Title>
      <SurveyComponent />
    </>
  )
}