import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function CompliancePage() {
  const [nonConformities, requirements, workers] = await Promise.all([
    db.nonConformity.findMany({
      include: {
        receipt: { select: { protocol: true } },
        receiptLine: { include: { product: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    db.roleRequirement.findMany({
      include: { roleProfile: true },
      orderBy: [
        { roleProfile: { name: "asc" } },
        { kind: "asc" },
        { title: "asc" },
      ],
      take: 300,
    }),
    db.worker.count({ where: { active: true } }),
  ]);
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Qualidade e documentação</p>
          <h1>Conformidade</h1>
          <p>
            Não conformidades de entrega e requisitos por função, preservados
            como domínios distintos.
          </p>
        </div>
        <span className={`badge ${nonConformities.length ? "red" : "green"}`}>
          {nonConformities.length} ocorrências
        </span>
      </header>
      {!workers && (
        <div className="notice mb-8">
          A planilha define requisitos, mas não contém cadastro nominal de
          colaboradores. Nenhuma pessoa foi inventada; o acompanhamento
          individual inicia após carga autorizada.
        </div>
      )}
      <section className="section-grid">
        <article>
          <div className="section-title">
            <h2>Não conformidades</h2>
          </div>
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Protocolo</th>
                  <th>Item</th>
                  <th>Descrição</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {nonConformities.length ? (
                  nonConformities.map((n) => (
                    <tr key={n.id}>
                      <td>{n.receipt.protocol}</td>
                      <td>{n.receiptLine?.product.name ?? "Geral"}</td>
                      <td>{n.description}</td>
                      <td>
                        <span className="badge red">{n.state}</span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="empty">
                      Nenhuma ocorrência registrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
        <article className="card">
          <div className="section-title">
            <h2>Requisitos importados</h2>
            <span className="badge">{requirements.length}</span>
          </div>
          <div className="decision-list">
            {requirements.slice(0, 24).map((r) => (
              <div className="notice success" key={r.id}>
                <strong>{r.roleProfile.name}</strong>
                <br />
                {r.title}
                <div className="muted text-xs">
                  {r.kind} · {r.sourceSheet} linha {r.sourceRow}
                </div>
              </div>
            ))}
          </div>
          {requirements.length > 24 && (
            <p className="muted text-xs">
              Exibindo 24 de {requirements.length} requisitos.
            </p>
          )}
        </article>
      </section>
    </>
  );
}
