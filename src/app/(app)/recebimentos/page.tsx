import {
  createReceipt,
  decideReceipt,
} from "@/modules/receipt/application/actions";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function ReceiptsPage() {
  const [competences, receipts] = await Promise.all([
    db.competence.findMany({
      where: { state: { in: ["PLANNED", "DUE", "PARTIAL", "OVERDUE"] } },
      include: { obligation: { include: { product: true } } },
      orderBy: [{ referenceYear: "desc" }, { referenceMonth: "desc" }],
      take: 200,
    }),
    db.receipt.findMany({
      include: {
        lines: { include: { product: true } },
        location: true,
        createdBy: true,
        nonConformities: true,
      },
      orderBy: { receivedAt: "desc" },
      take: 100,
    }),
  ]);
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Protocolo e aceite</p>
          <h1>Recebimentos</h1>
          <p>
            Entrega física, aceite fiscal, não conformidade e entrada em estoque
            são fatos separados.
          </p>
        </div>
        <span className="badge green">{receipts.length} protocolos</span>
      </header>
      <section className="card mb-8">
        <div className="section-title">
          <h2>Novo recebimento</h2>
        </div>
        {competences.length ? (
          <form action={createReceipt} className="form-grid">
            <label className="field-label wide">
              Competência
              <select className="select" name="competenceId" required>
                {competences.map((c) => (
                  <option value={c.id} key={c.id}>
                    {String(c.referenceMonth).padStart(2, "0")}/
                    {c.referenceYear} · {c.obligation.product.name} · devido{" "}
                    {c.quantityDue.toString()} {c.obligation.unitCode}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Quantidade entregue
              <input
                className="field"
                name="quantity"
                type="number"
                step="0.001"
                min="0.001"
                required
              />
            </label>
            <label className="field-label">
              Documento/NF
              <input className="field" name="documentNumber" />
            </label>
            <label className="field-label wide">
              Observações
              <textarea className="textarea" name="notes" rows={2} />
            </label>
            <div className="wide">
              <button className="button-primary">Protocolar entrega</button>
            </div>
          </form>
        ) : (
          <div className="notice">
            Gere competências ativas antes de protocolar uma entrega.
          </div>
        )}
      </section>
      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Protocolo</th>
              <th>Item</th>
              <th>Entregue</th>
              <th>Estado</th>
              <th>Fiscalização</th>
            </tr>
          </thead>
          <tbody>
            {receipts.length ? (
              receipts.map((r) => {
                const line = r.lines[0];
                return (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.protocol}</strong>
                      <div className="muted text-xs">
                        {r.receivedAt.toLocaleString("pt-BR")}
                      </div>
                    </td>
                    <td>{line?.product.name}</td>
                    <td>
                      {line?.quantityDelivered.toString()} {line?.unitCode}
                    </td>
                    <td>
                      <span
                        className={`badge ${r.state === "ACCEPTED" ? "green" : r.state === "REJECTED" ? "red" : "amber"}`}
                      >
                        {r.state}
                      </span>
                    </td>
                    <td>
                      {r.state === "SUBMITTED" && line ? (
                        <form action={decideReceipt} className="actions">
                          <input type="hidden" name="receiptId" value={r.id} />
                          <input type="hidden" name="lineId" value={line.id} />
                          <input
                            className="field"
                            style={{ maxWidth: 120 }}
                            name="accepted"
                            type="number"
                            step="0.001"
                            min="0"
                            max={line.quantityDelivered.toString()}
                            defaultValue={line.quantityDelivered.toString()}
                            required
                          />
                          <input
                            className="field"
                            style={{ maxWidth: 230 }}
                            name="reason"
                            placeholder="Motivo se houver rejeição"
                          />
                          <button className="button-primary">Decidir</button>
                        </form>
                      ) : (
                        <span className="muted text-xs">
                          {r.nonConformities.length
                            ? `${r.nonConformities.length} não conformidade(s)`
                            : "Decidido"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={5} className="empty">
                  Nenhum recebimento protocolado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
