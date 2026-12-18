import { Button, ButtonGroup } from "@dataesr/dsfr-plus"

export default function Answer() {
    const answerJson = {
        "reponse1": 'toto',
        "reponse2": 'tata' 
    }
    
    return (
    <>
        <div>
            Answers: {JSON.stringify(answerJson)}        
        </div>
        <div>
                <ButtonGroup align="center" isInlineFrom="sm" size="sm">
                  <Button aria-label="Télécharger les réponses" icon="clipboard-fill" size="sm" type="button">
                    Télécharger vos réponses (.xlsx,.xls)
                  </Button>
                  <Button aria-label="Télécharger les réponses" icon="clipboard-fill" size="sm" type="button">
                    Télécharger vos réponses (.doc)
                  </Button>
                </ButtonGroup>
              </div>
    </>
)
}