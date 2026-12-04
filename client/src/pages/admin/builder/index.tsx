import { Title } from "@dataesr/dsfr-plus"

import Forms from "./forms"

import "survey-core/survey-core.css"

export default function Builder() {
    return (
        <>
            <section>
                <Title className="fr-my-3w">Survey JS Builder</Title>
                <Forms />
            </section>
        </>
    )
}