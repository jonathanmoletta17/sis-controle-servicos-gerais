import { notFound } from "next/navigation";
import {
  allocateProduct,
  reviewWorkerDocument,
  uploadWorkerDocument,
} from "@/modules/workforce/application/actions";
import { db } from "@/shared/infrastructure/db";
import { signedQuantity } from "@/modules/stock/domain/balance";

export const dynamic = "force-dynamic";
export default async function WorkerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const worker = await db.worker.findUnique({
    where: { id },
    include: {
      contract: true,
      roleProfile: true,
      documents: {
        include: { requirement: true, file: true },
        orderBy: { title: "asc" },
      },
      allocations: {
        include: { product: true },
        orderBy: { allocatedAt: "desc" },
      },
    },
  });
  if (!worker) notFound();
  const movements = await db.stockMovement.findMany({
    where: { product: { class: { in: ["PPE", "UNIFORM"] } } },
    include: { product: true, location: true },
  });
  const balanceMap = new Map<
    string,
    {
      productId: string;
      locationId: string;
      label: string;
      unit: string;
      balance: number;
    }
  >();
  for (const m of movements) {
    const key = `${m.productId}:${m.locationId}`;
    const row = balanceMap.get(key) ?? {
      productId: m.productId,
      locationId: m.locationId,
      label: `${m.product.name} · ${m.location.name}`,
      unit: m.unitCode,
      balance: 0,
    };
    row.balance += signedQuantity(m.type, Number(m.quantity));
    balanceMap.set(key, row);
  }
  const stock = [...balanceMap.values()].filter((r) => r.balance > 0);
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Prontuário operacional</p>
          <h1>{worker.name}</h1>
          <p>
            {worker.roleProfile?.name ?? "Sem função"} ·{" "}
            {worker.contract.number}
          </p>
        </div>
        <span className="badge green">
          {worker.active ? "Ativo" : "Inativo"}
        </span>
      </header>
      <section className="section-grid">
        <article>
          <div className="section-title">
            <h2>Checklist documental</h2>
          </div>
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Requisito</th>
                  <th>Estado</th>
                  <th>Evidência</th>
                  <th>Revisão</th>
                </tr>
              </thead>
              <tbody>
                {worker.documents.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <strong>{doc.title}</strong>
                      <div className="muted text-xs">
                        {doc.requirement?.kind}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${doc.state === "VALID" ? "green" : doc.state === "REJECTED" || doc.state === "EXPIRED" ? "red" : "amber"}`}
                      >
                        {doc.state}
                      </span>
                    </td>
                    <td>
                      {doc.file ? (
                        <a
                          className="button-secondary"
                          href={`/api/files/${doc.file.id}/download`}
                        >
                          Baixar
                        </a>
                      ) : (
                        <form action={uploadWorkerDocument} className="actions">
                          <input type="hidden" name="id" value={doc.id} />
                          <input
                            type="hidden"
                            name="workerId"
                            value={worker.id}
                          />
                          <input
                            className="field"
                            name="file"
                            type="file"
                            accept="application/pdf,image/jpeg,image/png"
                            required
                          />
                          <button className="button-secondary">Anexar</button>
                        </form>
                      )}
                    </td>
                    <td>
                      <form action={reviewWorkerDocument} className="actions">
                        <input type="hidden" name="id" value={doc.id} />
                        <input
                          type="hidden"
                          name="workerId"
                          value={worker.id}
                        />
                        <select
                          className="select"
                          name="state"
                          defaultValue={
                            doc.state === "MISSING" ? "SUBMITTED" : doc.state
                          }
                        >
                          <option>SUBMITTED</option>
                          <option>VALID</option>
                          <option>EXPIRED</option>
                          <option>REJECTED</option>
                        </select>
                        <input className="field" name="expiresAt" type="date" />
                        <input
                          className="field"
                          name="notes"
                          placeholder="Nota da fiscalização"
                        />
                        <button className="button-secondary">Salvar</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="card">
          <div className="section-title">
            <h2>Uniforme e EPI</h2>
          </div>
          {stock.length ? (
            <form action={allocateProduct} className="form-grid">
              <input type="hidden" name="workerId" value={worker.id} />
              <label className="field-label wide">
                Item em estoque
                <select className="select" name="stockKey" required>
                  {stock.map((s) => (
                    <option
                      key={`${s.productId}:${s.locationId}`}
                      value={`${s.productId}:${s.locationId}`}
                    >
                      {s.label} · saldo {s.balance} {s.unit}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                Quantidade
                <input
                  className="field"
                  name="quantity"
                  type="number"
                  min="0.001"
                  step="0.001"
                  required
                />
              </label>
              <label className="field-label">
                Observação
                <input className="field" name="notes" />
              </label>
              <div className="wide">
                <button className="button-primary">Registrar alocação</button>
              </div>
            </form>
          ) : (
            <div className="notice">
              Nenhum uniforme/EPI aceito em estoque para alocação.
            </div>
          )}
          <div className="decision-list mt-4">
            {worker.allocations.map((a) => (
              <div className="notice success" key={a.id}>
                <strong>{a.product.name}</strong> · {a.quantity.toString()}{" "}
                {a.unitCode}
                <br />
                <span className="muted text-xs">
                  {a.allocatedAt.toLocaleString("pt-BR")}
                </span>
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  );
}
