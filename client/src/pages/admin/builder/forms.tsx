import 'survey-core/survey-core.css';
import { Model } from 'survey-core';
import { Survey } from 'survey-react-ui';

import surveyJson from "./jsonBuilder"

import "survey-core/survey-core.css"

export default function SurveyComponent() {
  const survey = new Model(surveyJson);

  survey.onComplete.add(() => {
    const dataObj = { postId: '1234567890', surveyResult: survey.data, status: 'active' };

    fetch(`/api/admin/answers`,{
      body: JSON.stringify(dataObj),
      headers: {
        "Content-Type": "application/json",
      },
      method: "POST",
    }).then(response => {
      if (!response.ok) {
      throw new Error("Could not post the survey results");
    }
    })
    
  });

  return <Survey model={survey} />;
}