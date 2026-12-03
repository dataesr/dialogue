import { Button, ButtonGroup, Col, Container, Link, Modal, ModalContent, ModalTitle, Row, Title } from "@dataesr/dsfr-plus";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router-dom";

import type { Space, SpaceLight } from "../../../../../../../../../server/src/types/space";
import SpaceForm from "./form";

const { VITE_PAYSAGE_URL } = import.meta.env;

const SPACE_TYPE = [
  { key: "reponse", label: "Répondant" },
  { key: "supervision_s", label: "Superviseur niveau 1" },
  { key: "supervision_v", label: "Superviseur niveau 2" },
  { key: "admin", label: "Administrateur" },
];

export default function Spaces({ spaces = [] }: { spaces: SpaceLight[] }) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [selectedSpace, setSelectedSpace] = useState<Space | undefined>();
  const queryClient = useQueryClient();
  const { campaignId, vintageId } = useParams();

  const handleDelete = async (event: React.MouseEvent<HTMLButtonElement, MouseEvent>, spaceId: string) => {
    event.preventDefault();
    await fetch(`/api/admin/campaigns/${campaignId}/vintages/${vintageId}/spaces/${spaceId}`, {
      headers: {
        "Content-Type": "application/json",
      },
      method: "DELETE",
    });
    queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] });
  };

  return (
    <Container fluid>
      <Modal isOpen={isOpen} hide={() => setIsOpen(false)} size="lg">
        <ModalTitle>{selectedSpace ? `Repousser la date de fermeture` : "Créer un espace"}</ModalTitle>
        <ModalContent>
          <SpaceForm
            afterSubmit={() => {
              queryClient.invalidateQueries({ queryKey: ["campaigns", campaignId, "vintages", vintageId] });
              setIsOpen(false);
            }}
            s={selectedSpace}
          />
        </ModalContent>
      </Modal>
      <Row>
        <Col xs={12} md={8}>
          <Title as="h2">Espaces</Title>
        </Col>
        <Col xs={12} md={4} style={{ textAlign: "right" }}>
          <Button
            size="sm"
            className="fr-mb-2w"
            onClick={(event) => {
              event.preventDefault();
              setSelectedSpace(undefined);
              setIsOpen(true);
            }}
          >
            Nouvel espace
          </Button>
        </Col>
      </Row>
      <Row>
        <Col>
          <div className="fr-table" id="table-0-component">
            <div className="fr-table__wrapper">
              <div className="fr-table__container">
                <div className="fr-table__content">
                  <table>
                    <thead>
                      <tr>
                        <th>Etablissement</th>
                        <th>Type</th>
                        <th>Fermeture</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {(spaces ?? []).map((space: SpaceLight) => (
                        <tr key={space._id.toString()}>
                          <td>
                            <Link href={`${VITE_PAYSAGE_URL}/structures/${space.structureId}/presentation`} target="_blank">
                              {space?.structure?.name ?? space?.structureId}
                            </Link>
                          </td>
                          <td>{SPACE_TYPE.find((item) => item.key === space.type)?.label ?? "Type inconnu"}</td>
                          <td>{space.closedAt?.toString()}</td>
                          <td>
                            <ButtonGroup isInlineFrom="sm" size="sm" align="right">
                              <Button
                                onClick={(event) => {
                                  event.preventDefault();
                                  setSelectedSpace(space);
                                  setIsOpen(true);
                                }}
                                variant="secondary"
                              >
                                Repousser
                              </Button>
                              <Button color="error" onClick={(event) => handleDelete(event, space._id.toString())} variant="secondary" icon="delete-bin-line" title="Supprimer" />
                            </ButtonGroup>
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
