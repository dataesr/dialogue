import "survey-core/survey-core.css"

import { Model } from "survey-core"
import { Survey } from "survey-react-ui"

import surveyJson from "./jsonBuilder"

export default function SurveyComponent() {
  const survey = new Model(surveyJson)

  survey.onComplete.add(async () => {
    const dataObj = { postId: '1234567890', formId: 'temp', spaceId: 'temp', surveyResult: survey.data, status: "active" }
    const response = await fetch("/api/admin/answers", {
      body: JSON.stringify(dataObj),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    })
    if (!response.ok) {
      throw new Error("Could not post the survey results")
    }
  })

  return <Survey model={survey} />
}