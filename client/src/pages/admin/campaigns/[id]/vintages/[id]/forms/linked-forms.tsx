import { Button, Container, Row, Col } from "@dataesr/dsfr-plus";

import type { Form } from "../../../../../../../../../server/src/types/forms";

type FormListItem = Omit<Form, "_id"> & { _id: string };

export default function LinkedForms({ forms }: { forms: FormListItem[] }) {
  return (
    <Container fluid>
      <Row>
        <Col xs={12}>
          <div className="fr-table">
            <div className="fr-table__wrapper">
              <div className="fr-table__container">
                <div className="fr-table__content">
                  <table>
                    <thead>
                      <tr>
                        <th>Nom du formulaire</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {forms.map((form) => (
                        <tr key={form._id}>
                          <td>{form.name}</td>
                          <td style={{ textAlign: "right" }}>
                            <Button size="sm" color="error" icon="delete-bin-line" title="Supprimer" variant="secondary" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
}
