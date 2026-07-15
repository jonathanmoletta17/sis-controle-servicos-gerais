import { CheckCircle2, CircleAlert } from "lucide-react";
import { decideDomain } from "@/modules/governance/application/actions";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function DecisionsPage() {
  const decisions = await db.domainDecision.findMany({
    orderBy: [{ state: "asc" }, { createdAt: "asc" }],
  });
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Governança do domínio</p>
          <h1>Decisões pendentes</h1>
          <p>
            As lacunas da planilha ficam explícitas e auditáveis. Nenhuma
            interpretação vira regra operacional silenciosamente.
          </p>
        </div>
        <span className="badge amber">
          {decisions.filter((d) => d.state === "OPEN").length} abertas
        </span>
      </header>
      <div className="decision-list">
        {decisions.map((item) => (
          <details
            className="decision glass-card"
            key={item.id}
            open={item.key === "contract-reference" && item.state === "OPEN"}
          >
            <summary>
              <div>
                <strong>{item.question}</strong>
                <div className="muted text-xs mt-2">Chave: {item.key}</div>
              </div>
              <span
                className={`badge ${item.state === "DECIDED" ? "green" : "amber"}`}
              >
                {item.state === "DECIDED" ? (
                  <CheckCircle2 className="size-3" />
                ) : (
                  <CircleAlert className="size-3" />
                )}
                {item.state}
              </span>
            </summary>
            {item.state === "DECIDED" ? (
              <div className="notice success mt-4">
                <strong>Decisão:</strong> {item.decision}
                <br />
                <span className="muted">{item.rationale}</span>
              </div>
            ) : (
              <form action={decideDomain} className="form-grid">
                <input type="hidden" name="key" value={item.key} />
                <label className="field-label wide">
                  Decisão
                  <textarea
                    className="textarea"
                    name="decision"
                    rows={3}
                    required
                    placeholder={
                      item.key === "contract-reference"
                        ? "Ex.: Contrato 003/2025, vigente de … a …"
                        : "Registre a regra aprovada"
                    }
                  />
                </label>
                <label className="field-label wide">
                  Fundamentação
                  <textarea
                    className="textarea"
                    name="rationale"
                    rows={2}
                    placeholder="Documento, responsável ou critério usado"
                  />
                </label>
                <div className="wide actions">
                  <button className="button-primary">Registrar decisão</button>
                </div>
              </form>
            )}
          </details>
        ))}
      </div>
    </>
  );
}
