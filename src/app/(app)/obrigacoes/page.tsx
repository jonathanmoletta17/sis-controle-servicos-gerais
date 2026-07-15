import {
  activateReviewedObligations,
  approveObligation,
} from "@/modules/governance/application/actions";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function ObligationsPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const params = await searchParams;
  const obligations = await db.obligation.findMany({
    where: params.estado === "revisao" ? { needsReview: true } : undefined,
    include: { product: true, roleProfile: true, location: true },
    orderBy: [
      { needsReview: "desc" },
      { sourceSheet: "asc" },
      { sourceRow: "asc" },
    ],
    take: 300,
  });
  const [contractDecision, readyCount] = await Promise.all([
    db.domainDecision.findUnique({ where: { key: "contract-reference" } }),
    db.obligation.count({ where: { state: "DRAFT", needsReview: false } }),
  ]);
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Regras contratuais</p>
          <h1>Obrigações</h1>
          <p>
            Recorrência, quantidade e escopo permanecem separados do histórico
            informal da planilha.
          </p>
        </div>
        {contractDecision?.state === "DECIDED" && readyCount > 0 ? (
          <form action={activateReviewedObligations}>
            <button className="button-primary">
              Ativar {readyCount} regras validadas
            </button>
          </form>
        ) : (
          <span className="badge amber">Contrato não confirmado</span>
        )}
      </header>
      <div className="toolbar">
        <a className="button-secondary" href="/obrigacoes">
          Todas
        </a>
        <a className="button-secondary" href="/obrigacoes?estado=revisao">
          Somente revisão
        </a>
      </div>
      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>Regra</th>
              <th>Escopo</th>
              <th>Estado</th>
              <th>Validação</th>
            </tr>
          </thead>
          <tbody>
            {obligations.map((item) => (
              <tr key={item.id}>
                <td>
                  <strong>{item.product.name}</strong>
                  <div className="muted text-xs">
                    {item.sourceSheet} · linha {item.sourceRow}
                  </div>
                </td>
                <td>
                  {item.baseQuantity.toString()} {item.unitCode}
                  <div className="muted text-xs">{item.recurrence}</div>
                </td>
                <td>
                  {item.roleProfile?.name ??
                    item.location?.name ??
                    item.scopeType}
                </td>
                <td>
                  <span
                    className={`badge ${item.state === "ACTIVE" ? "green" : ""}`}
                  >
                    {item.state}
                  </span>
                </td>
                <td>
                  {item.needsReview ? (
                    <details>
                      <summary className="badge amber">Revisar</summary>
                      <form action={approveObligation} className="mt-4">
                        <input type="hidden" name="id" value={item.id} />
                        <input
                          className="field"
                          name="reason"
                          required
                          minLength={8}
                          placeholder="Fundamentação da validação"
                        />
                        <button className="button-primary mt-2">
                          Validar e ativar
                        </button>
                        <p className="muted text-xs max-w-md">
                          {item.reviewReason}
                        </p>
                      </form>
                    </details>
                  ) : (
                    <span className="badge green">Sem alerta</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
