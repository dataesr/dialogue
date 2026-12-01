import { Title } from "@dataesr/dsfr-plus"
import 'survey-core/survey-core.css';
import Forms from './forms';

export default function Builder() {
    return(
        <>
            <section>
                <Title className="fr-my-3w">Survey JS Builder</Title>            
                <Forms />
            </section>
        </>
    )
}