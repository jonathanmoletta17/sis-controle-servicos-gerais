import { requireRole } from "@/shared/auth/dal";
import { db } from "@/shared/infrastructure/db";
import { decideDomain } from "@/modules/governance/application/actions";

export default async function DecisionsPage() {
  const session = await requireRole(["ADMIN", "FISCAL"]);
  const decisions = await db.domainDecision.findMany({
    orderBy: [{ state: "asc" }, { createdAt: "asc" }],
  });

  const open = decisions.filter((d) => d.state === "OPEN");
  const decided = decisions.filter((d) => d.state !== "OPEN");

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Governança</p>
          <h1>Decisões de domínio</h1>
          <p>
            Perguntas que a planilha não responde. A fiscalização precisa decidir
            antes de ativar obrigações contratuais e competências automáticas.
          </p>
        </div>
      </header>

      {open.length > 0 && (
        <section style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 16, margin: "0 0 14px" }}>
            Em aberto ({open.length})
          </h2>
          <div className="decision-list">
            {open.map((d) => (
              <details key={d.id} className="card decision">
                <summary>
                  <span>
                    <strong style={{ fontSize: 13 }}>{d.question}</strong>
                    {d.context && (
                      <span className="muted text-xs" style={{ marginTop: 4, display: "block" }}>
                        {d.context}
                      </span>
                    )}
                  </span>
                  <span className="badge amber">Aberta</span>
                </summary>
                <form action={decideDomain}>
                  <input type="hidden" name="id" value={d.id} />
                  <label className="field-label">
                    Decisão
                    <input
                      name="decision"
                      className="field"
                      required
                      placeholder="Ex: Sim, aplicar regra dias_restantes"
                    />
                  </label>
                  <label className="field-label" style={{ marginTop: 10 }}>
                    Justificativa
                    <textarea
                      name="rationale"
                      className="textarea"
                      rows={2}
                      placeholder="Contexto da decisão"
                    />
                  </label>
                  <div style={{ marginTop: 12 }}>
                    <button className="button-primary" type="submit">
                      Registrar decisão
                    </button>
                  </div>
                </form>
              </details>
            ))}
          </div>
        </section>
      )}

      {decided.length > 0 && (
        <section>
          <h2 style={{ fontSize: 16, margin: "0 0 14px" }}>
            Decididas ({decided.length})
          </h2>
          <div className="decision-list">
            {decided.map((d) => (
              <details key={d.id} className="card decision">
                <summary>
                  <span>
                    <strong style={{ fontSize: 13 }}>{d.question}</strong>
                    <span className="muted text-xs" style={{ marginTop: 4, display: "block" }}>
                      {d.decision}
                    </span>
                  </span>
                  <span className={`badge ${d.state === "DECIDED" ? "green" : "amber"}`}>
                    {d.state === "DECIDED" ? "Decidida" : "Superada"}
                  </span>
                </summary>
                {d.rationale && (
                  <div style={{ marginTop: 12, fontSize: 12, color: "var(--muted)" }}>
                    <strong>Justificativa:</strong> {d.rationale}
                  </div>
                )}
                {d.decidedAt && (
                  <div style={{ marginTop: 6, fontSize: 11, color: "var(--muted)" }}>
                    Decidida em {new Date(d.decidedAt).toLocaleDateString("pt-BR")}
                  </div>
                )}
              </details>
            ))}
          </div>
        </section>
      )}

      {decisions.length === 0 && (
        <div className="card empty">
          Nenhuma decisão de domínio cadastrada.
        </div>
      )}
    </>
  );
}
