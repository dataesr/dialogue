import { Alert, Badge, Button, Col, Container, Row, Select, SelectOption, Text, TextInput, Title } from "@dataesr/dsfr-plus"
import { useQuery } from "@tanstack/react-query"
import { useContext, useState } from "react"

import type { Log } from "../../../../../server/src/commons/types/logs"
import Loader from "../../../components/loader"
import { AuthContext } from "../../../contexts/AuthContext"

type SortField = "timestamp" | "user" | "action" | "collection"
type SortOrder = "asc" | "desc"

function sortValue(log: Log, field: SortField): string | number {
  if (field === "timestamp") return new Date(log.timestamp).getTime()
  return log[field] ?? ""
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "∅"
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}

export default function Logs() {
  const { dialogRole } = useContext(AuthContext)
  if (dialogRole !== "admin") window.location.replace("/404")

  const {
    data: logs,
    isError,
    isLoading,
  } = useQuery<Log[]>({
    queryKey: ["logs"],
    queryFn: async () => {
      const response = await fetch("/api/admin/audit_logs")
      if (!response.ok) throw new Error(`Erreur ${response.status}`)
      return response.json()
    },
  })

  const [now] = useState(() => Date.now())
  const [filters, setFilters] = useState({ search: "", user: "all", action: "all", collection: "all", period: "7" })
  const [sort, setSort] = useState<{ field: SortField; order: SortOrder }>({
    field: "timestamp",
    order: "desc",
  })

  const uniqueItem = (get: (log: Log) => string) =>
    Array.from(new Set((logs ?? []).map(get)))
      .filter(Boolean)
      .sort()

  const options = {
    user: uniqueItem((l) => l.user),
    action: uniqueItem((l) => l.action),
    collection: uniqueItem((l) => l.collection),
  }

  // Début de la période en ms ("all" = pas de borne) : jours × 24 h × 60 min × 60 s × 1000 ms
  const since = filters.period === "all" ? 0 : now - Number(filters.period) * 24 * 60 * 60 * 1000
  // Recherche insensible à la casse et aux espaces en début/fin
  const search = filters.search.trim().toLowerCase()
  const direction = sort.order === "asc" ? 1 : -1

  const rows = (logs ?? [])
    .filter((log) => {
      if (new Date(log.timestamp).getTime() < since) return false
      if (filters.user !== "all" && log.user !== filters.user) return false
      if (filters.action !== "all" && log.action !== filters.action) return false
      if (filters.collection !== "all" && log.collection !== filters.collection) return false
      if (search) {
        const haystack = [log.user, log.action, log.collection, String(log.documentId), ...(log.changes ?? []).map((c) => c.field)]
        if (!haystack.join(" ").toLowerCase().includes(search)) return false
      }
      return true
    })
    .sort((a, b) => {
      const va = sortValue(a, sort.field)
      const vb = sortValue(b, sort.field)
      return (va < vb ? -1 : va > vb ? 1 : 0) * direction // direction vaut 1 ou -1 et permet d'inverser le sens
    })

  const setFilter = (key: "search" | "user" | "action" | "collection" | "period", value: string) => setFilters((prev) => ({ ...prev, [key]: value }))
  const toggleSort = (field: SortField) => setSort((prev) => (prev.field === field ? { field, order: prev.order === "asc" ? "desc" : "asc" } : { field, order: field === "timestamp" ? "desc" : "asc" }))

  return (
    <>
      <Title className="fr-my-3w">Logs</Title>
      {isError && <Alert description="Erreur au chargement des logs" variant="error" />}
      {!isError && isLoading && <><Text>Chargement des logs</Text><Loader /></>}
      {!isError && !isLoading && (
        <Container fluid>
          <Row gutters>
            <Col md={6}>
              <TextInput label="Recherche" onChange={(e) => setFilter("search", e.target.value)} value={filters.search} />
            </Col>
            <Col md={6}>
              <Select aria-label="Période" label="Période" onChange={(key) => setFilter("period", String(key))} value={filters.period}>
                <SelectOption key="1">Dernier jour</SelectOption>
                <SelectOption key="7">7 derniers jours</SelectOption>
                <SelectOption key="30">30 derniers jours</SelectOption>
                <SelectOption key="90">90 derniers jours</SelectOption>
                <SelectOption key="all">Tout</SelectOption>
              </Select>
            </Col>
            <Col md={6}>
              <Select label="Utilisateur" onChange={(key) => setFilter("user", String(key))} value={filters.user}>
                {["all", ...options.user].map((u) => (
                  <SelectOption key={u}>{u === "all" ? "Tous" : u}</SelectOption>
                ))}
              </Select>
            </Col>
            <Col md={6}>
              <Select label="Action" onChange={(key) => setFilter("action", String(key))} value={filters.action}>
                {["all", ...options.action].map((a) => (
                  <SelectOption key={a}>{a === "all" ? "Toutes" : a === "create" ? "Création" : a === "update" ? "Modification" : a === "delete" ? "Suppression" : a}</SelectOption>
                ))}
              </Select>
            </Col>
            <Col md={6}>
              <Select label="Collection" onChange={(key) => setFilter("collection", String(key))} value={filters.collection}>
                {["all", ...options.collection].map((c) => (
                  <SelectOption key={c}>{c === "all" ? "Toutes" : c}</SelectOption>
                ))}
              </Select>
            </Col>
            <Col md={6}>
              <Button className="fr-mt-5w" variant="secondary" size="sm" onClick={() => setFilters({ search: "", user: "all", action: "all", collection: "all", period: "7" })}>
                Réinitialiser les filtres
              </Button>
            </Col>
          </Row>
          <Row>
            <Col>
              <Text size="sm" className="fr-m-0 fr-mt-3w">
                {rows.length} log{rows.length > 1 ? "s" : ""} sur {logs?.length ?? 0}
                {/* TODO: pagination ? */}
              </Text>
            </Col>
          </Row>
          <Row>
            <Col style={{ minWidth: 0 }}>
              <div className="fr-table">
                <div className="fr-table__wrapper" style={{ width: "100%" }}>
                  <div className="fr-table__container">
                    <div className="fr-table__content">
                      <table>
                        <thead>
                          <tr>
                            <th scope="col">
                              <button className="fr-btn fr-btn--tertiary-no-outline fr-btn--sm" onClick={() => toggleSort("timestamp")} type="button">
                                Date
                                {sort.field === "timestamp" && (sort.order === "asc" ? " ▲" : " ▼")}
                              </button>
                            </th>
                            <th scope="col">
                              <button className="fr-btn fr-btn--tertiary-no-outline fr-btn--sm" onClick={() => toggleSort("user")} type="button">
                                Utilisateur
                                {sort.field === "user" && (sort.order === "asc" ? " ▲" : " ▼")}
                              </button>
                            </th>
                            <th scope="col">
                              <button className="fr-btn fr-btn--tertiary-no-outline fr-btn--sm" onClick={() => toggleSort("action")} type="button">
                                Action
                                {sort.field === "action" && (sort.order === "asc" ? " ▲" : " ▼")}
                              </button>
                            </th>
                            <th scope="col">
                              <button className="fr-btn fr-btn--tertiary-no-outline fr-btn--sm" onClick={() => toggleSort("collection")} type="button">
                                Collection
                                {sort.field === "collection" && (sort.order === "asc" ? " ▲" : " ▼")}
                              </button>
                            </th>
                            <th scope="col">Modifications</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.length === 0 && (
                            <tr>
                              <td colSpan={5}>Aucun log sur cette période</td>
                            </tr>
                          )}
                          {rows.map((log) => (
                            <tr key={String(log._id)}>
                              <td>{new Date(log.timestamp).toLocaleString("fr-FR").split(" ")[0]}</td>
                              <td>{log.user}</td>
                              <td>
                                <Badge color={log.action === "create" ? "success" : log.action === "update" ? "info" : "error"} size="sm">
                                  {log.action === "create" ? "Création" : log.action === "update" ? "Modification" : "Suppression"}
                                </Badge>
                              </td>
                              <td>{log.collection}</td>
                              <td>
                                {log.action === "update"
                                  ? (log.changes ?? []).map((c) => (
                                      <div key={c.field}>
                                        <strong>{c.field}</strong> : {formatValue(c.from)} =&gt; {formatValue(c.to)}
                                      </div>
                                    ))
                                  : `_id=${[log.documentId].flat().join(", ")}`}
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
      )}
    </>
  )
}
