import { notFound } from "next/navigation";
import {
  allocateProduct,
  reviewWorkerDocument,
  uploadWorkerDocument,
} from "@/modules/workforce/application/actions";
import { db } from "@/shared/infrastructure/db";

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
        include: { product: true, proofFile: true },
        orderBy: { allocatedAt: "desc" },
      },
    },
  });
  if (!worker) notFound();
  const products = await db.product.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Prontuário do terceirizado</p>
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
          <div className="section-title"><h2>Registrar entrega</h2></div>
          {products.length ? (
            <form action={allocateProduct} className="form-grid">
              <input type="hidden" name="workerId" value={worker.id} />
              <input type="hidden" name="returnTo" value="worker" />
              <label className="field-label wide">
                Material
                <select className="select" name="productId" required>
                  {products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.unitCode}</option>)}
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
              <label className="field-label">Data da entrega
                <input className="field" name="deliveredAt" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
              </label>
              <label className="field-label">Recebimento confirmado
                <select className="select" name="receiptConfirmed" defaultValue="yes"><option value="yes">Sim</option><option value="no">Pendente</option></select>
              </label>
              <label className="field-label">
                Observação
                <input className="field" name="notes" />
              </label>
              <label className="field-label wide">Foto ou comprovante da entrega (opcional)
                <input className="field" name="proof" type="file" accept="image/jpeg,image/png" />
              </label>
              <div className="wide">
                <button className="button-primary">Registrar entrega</button>
              </div>
            </form>
          ) : (
            <div className="notice">
              Nenhum material ativo no catálogo.
            </div>
          )}
          <div className="decision-list mt-4">
            {worker.allocations.map((a) => (
              <div className="notice success" key={a.id}>
                <strong>{a.product.name}</strong> · {a.quantity.toString()}{" "}
                {a.unitCode}
                <br />
                <span className="muted text-xs">
                  {a.allocatedAt.toLocaleDateString("pt-BR")} · {a.receiptConfirmedAt ? "recebimento confirmado" : "confirmação pendente"}
                </span>
                {a.proofFile && <><br /><a className="button-secondary mt-4" href={`/api/files/${a.proofFile.id}/download`}>Abrir comprovante</a></>}
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  );
}
