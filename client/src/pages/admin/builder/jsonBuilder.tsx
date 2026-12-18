const surveyJson = {
  "title": "NPS Survey Question",
  "logo": "https://surveyjs.io/Content/Images/examples/logo.png",
  "logoHeight": "60px",
  "completedHtml": "<h3>Thank you for your feedback</h3>",
  "completedHtmlOnCondition": [
    {
      "html": "<h3>Thank you for your feedback</h3> <h4>We are glad that you love our product. Your ideas and suggestions will help us make it even better.</h4>"
    },
    {
      "html": "<h3>Thank you for your feedback</h3> <h4>We are glad that you shared your ideas with us. They will help us make our product better.</h4>"
    }
  ],
  "pages": [
    {
      "name": "page1",
      "elements": [
        {
          "type": "text",
          "name": "question2",
          "title": "Quel est votre nom ?"
        },
        {
          "type": "matrixdropdown",
          "name": "question1",
          "title": "Connaissance des coûts des activités",
          "description": "Coûts et revenus des activités en euros (€)",
          "alternateRows": true,
          "columns": [
            {
              "name": "column1",
              "title": "Coûts E, EC",
              "inputType": "number"
            },
            {
              "name": "column2",
              "title": "Coûts BIATSS",
              "inputType": "number"
            },
            {
              "name": "column3",
              "title": "Coûts de fonctionnement",
              "inputType": "number"
            },
            {
              "name": "column4",
              "title": "Coûts d'amortissement",
              "inputType": "number"
            },
            {
              "name": "column5",
              "title": "Revenus",
              "inputType": "number"
            },
            {
              "name": "column6",
              "title": "Total",
              "cellType": "expression",
              "totalType": "sum",
              "totalFormat": "Coût total : {0}",
              "totalCurrency": "EUR",
              "expression": "sum({row.column1},{row.column2},{row.column3},{row.column4},{row.column5})"
            }
          ],
          "cellType": "text",
          "rows": [
            {
              "value": "row1",
              "text": "Formation accréditée"
            },
            {
              "value": "row2",
              "text": "Formation hors champ de l'accréditation"
            },
            {
              "value": "row3",
              "text": "Formation doctorale"
            },
            {
              "value": "row4",
              "text": "Activités de recherche"
            },
            {
              "value": "row5",
              "text": "Création et exploitation de plateformes scientifiques et technologiques"
            }
          ]
        },
        {
          "type": "file",
          "name": "Importer votre logo",
          "allowImagesPreview": false,
          "acceptedCategories": [
            "image"
          ]
        },
        {
          "type": "file",
          "name": "Importer votre document ici",
          "allowImagesPreview": false,
          "acceptedCategories": [
            "document"
          ]
        }
      ]
    }
  ]
}

export default surveyJson