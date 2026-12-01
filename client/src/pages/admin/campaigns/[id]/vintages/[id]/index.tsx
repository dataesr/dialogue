import { Alert, Breadcrumb, Button, Container, Col, Link, Row, Text, Title, Modal, ModalTitle, ModalContent, TextInput } from "@dataesr/dsfr-plus";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router-dom";

import type { Form } from "../../../../../../../../server/src/types/forms";
import type { VintageWithForms } from "../../../../../../../../server/src/types/vintage";
import VintageFormComponent from "../form";
import Spaces from "./spaces";

function LinkedForms({ forms }: { forms: FormListItem[] }) {
  return (
    <Container fluid>
      <Row>
        <Col xs={12}>
          <Title as="h3">Liste des formulaires liés</Title>
        </Col>
      </Row>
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
                      </tr>
                    </thead>
                    <tbody>
                      {forms.map((form) => (
                        <tr key={form._id}>
                          <td>{form.name}</td>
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

type FormListItem = Omit<Form, "_id"> & { _id: string };
type VintageData = Omit<VintageWithForms, "forms"> & { forms: FormListItem[] };

function LinkForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [linkError, setLinkError] = useState(false);
  const { campaignId, vintageId } = useParams();
  const queryClient = useQueryClient();

  const linkForm = async (formId: string) => {
    setLinkError(false);
    const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/forms`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ formId }),
    });
    if (!response.ok) return setLinkError(true);
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] });
    setIsOpen(false);
  };

  const {
    data: forms = [],
    isError,
    isLoading,
  } = useQuery<FormListItem[]>({
    queryKey: ["forms"],
    queryFn: async () => {
      const response = await fetch("/api/admin/forms");
      if (!response.ok) throw new Error(`Erreur ${response.status}`);
      return response.json();
    },
    enabled: isOpen,
  });

  const filteredForms = forms.filter((form) => form.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Ajouter un formulaire au millésime</Button>
      <Modal isOpen={isOpen} hide={() => setIsOpen(false)} size="lg">
        <ModalTitle>Lié un formulaire</ModalTitle>
        <ModalContent>
          <Container>
            <form onSubmit={(e) => e.preventDefault()}>
              <Row verticalAlign="bottom">
                <Col xs={12} md={8}>
                  <TextInput label="Nom du formulaire" value={search} onChange={(e) => setSearch(e.target.value)} />
                </Col>
                <Col xs={12} md={4}>
                  <Button type="submit">Rechercher</Button>
                </Col>
              </Row>
              <Row>
                <Col>
                  {linkError && <Alert description="Erreur lors de la liaison du formulaire" variant="error" />}
                  {isError && <Alert description="Erreur au chargement des formulaires" variant="error" />}
                  {!isError && isLoading && <Text>Chargement des formulaires...</Text>}
                  {!isError && !isLoading && filteredForms.length === 0 && (
                    <Text>
                      <i>Aucun résultat</i>
                    </Text>
                  )}
                  {!isError && !isLoading && filteredForms.length > 0 && (
                    <ul>
                      {filteredForms.map((form) => (
                        <li key={form._id}>
                          <strong>{form.name}</strong>
                          <Text>
                            <i>{form.description}</i>
                          </Text>
                          <div>
                            <Button size="sm" color="brown-cafe-creme" onClick={() => linkForm(form._id)}>
                              Lier ce formulaire
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Col>
              </Row>
            </form>
          </Container>
        </ModalContent>
      </Modal>
    </>
  );
}

function Forms({ forms }: { forms: FormListItem[] }) {
  return (
    <Container fluid>
      <Row>
        <Col xs={12} md={8}>
          <Title as="h2">Formulaires</Title>
        </Col>
        <Col xs={12} md={4}>
          <LinkForm />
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

export default function Vintage() {
  const { campaignId, vintageId } = useParams();
  const [vintage, setVintage] = useState<VintageData>();
  const queryClient = useQueryClient();

  const { isError, isLoading } = useQuery({
    queryKey: ["campaigns", campaignId, "vintages", vintageId],
    queryFn: async () => {
      const response = await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}`);
      if (!response.ok) throw new Error(`Erreur ${response.status}`);
      const _vintage = await response.json();
      setVintage(_vintage);
      return "";
    },
  });

  return (
    <Container fluid>
      {isError && <Alert description="Erreur au chargement du millésime" variant="error" />}
      {!isError && isLoading && <Text>Chargement du millésime...</Text>}
      {!isError && !isLoading && (
        <>
          <Row>
            <Col xs={12} md={12}>
              <Breadcrumb>
                <Link href="/">Campagnes</Link>
                <Link href={`/campagnes/${campaignId}`}>Campagne {vintage?.campaignName}</Link>
                <Link>Millésime {vintage?.name}</Link>
              </Breadcrumb>
            </Col>
          </Row>

          <Row className="fr-mb-5w">
            <Col xs={12} md={12}>
              <Title className="fr-my-3w">Millésime {vintage?.name}</Title>
              <Text className="fr-text-mention--grey" size="xs">
                <i>
                  Dernière modification le {String(vintage?.modifiedAt)} par {vintage?.modifiedBy}
                </i>
              </Text>
              <VintageFormComponent
                afterSubmit={() => {
                  queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] });
                }}
                v={vintage}
              />
            </Col>
          </Row>

          <Row className="fr-my-5w">
            <Col xs={12} md={12}>
              <Forms forms={vintage?.forms ?? []} />
            </Col>
          </Row>

          <Row className="fr-my-5w">
            <Col xs={12} md={12}>
              <Spaces spaces={vintage?.spaces ?? []} />
            </Col>
          </Row>
        </>
      )}
    </Container>
  );
}
