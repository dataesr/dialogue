import { Container, Row, Col, Title } from "@dataesr/dsfr-plus";
import LinkedForms from "./linked-forms";

import type { Form } from "../../../../../../../../../server/src/types/forms";
import LinkForm from "./link-form";

type FormListItem = Omit<Form, "_id"> & { _id: string };

export default function Forms({ forms }: { forms: FormListItem[] }) {
  return (
    <Container fluid>
      <Row>
        <Col xs={12} md={8}>
          <Title as="h2">Formulaires</Title>
        </Col>
        <Col xs={12} md={4} style={{ textAlign: "right" }}>
          <LinkForm />
        </Col>
      </Row>
      <Row>
        <Col xs={12}>
          <Title as="h3">Liste des formulaires liés</Title>
        </Col>
      </Row>
      <Row>
        <Col>
          <LinkedForms forms={forms} />
        </Col>
      </Row>
    </Container>
  );
}
