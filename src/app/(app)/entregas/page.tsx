import Link from "next/link";
import { allocateProduct } from "@/modules/workforce/application/actions";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function DeliveriesPage() {
  const [workers, products, deliveries] = await Promise.all([
    db.worker.findMany({ where: { active: true }, include: { roleProfile: true }, orderBy: { name: "asc" } }),
    db.product.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.individualAllocation.findMany({ include: { worker: true, product: true, proofFile: true }, orderBy: { allocatedAt: "desc" }, take: 300 }),
  ]);
  return <>
    <header className="page-header"><div><p className="eyebrow">Controle individual</p><h1>Entregas</h1>
      <p>Registre cada material entregue e mantenha o histórico de recebimento por terceirizado.</p></div>
      <span className="badge green">{deliveries.length} registros</span></header>
    <section className="card mb-8"><div className="section-title"><h2>Nova entrega</h2></div>
      {workers.length ? <form action={allocateProduct} className="form-grid">
        <input type="hidden" name="returnTo" value="deliveries" />
        <label className="field-label">Terceirizado<select className="select" name="workerId" required>{workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.name} · {worker.roleProfile?.name ?? "sem função"}</option>)}</select></label>
        <label className="field-label">Material<select className="select" name="productId" required>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.unitCode}</option>)}</select></label>
        <label className="field-label">Quantidade<input className="field" name="quantity" type="number" min="0.001" step="0.001" required /></label>
        <label className="field-label">Data da entrega<input className="field" name="deliveredAt" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label>
        <label className="field-label">Recebimento confirmado<select className="select" name="receiptConfirmed" defaultValue="yes"><option value="yes">Sim</option><option value="no">Pendente</option></select></label>
        <label className="field-label">Observação<input className="field" name="notes" /></label>
        <label className="field-label wide">Foto ou comprovante da entrega (opcional)<input className="field" name="proof" type="file" accept="image/jpeg,image/png" /></label>
        <div className="wide"><button className="button-primary">Registrar entrega</button></div>
      </form> : <div className="empty">Cadastre um terceirizado antes de registrar entregas. <Link href="/terceirizados">Abrir cadastro →</Link></div>}
    </section>
    <div className="data-table-wrap"><table><thead><tr><th>Data</th><th>Terceirizado</th><th>Material</th><th>Quantidade</th><th>Recebimento</th><th>Comprovante</th><th></th></tr></thead>
      <tbody>{deliveries.length ? deliveries.map((delivery) => <tr key={delivery.id}>
        <td>{delivery.allocatedAt.toLocaleDateString("pt-BR")}</td><td><strong>{delivery.worker.name}</strong></td><td>{delivery.product.name}</td>
        <td>{delivery.quantity.toString()} {delivery.unitCode}</td><td><span className={`badge ${delivery.receiptConfirmedAt ? "green" : "amber"}`}>{delivery.receiptConfirmedAt ? "Confirmado" : "Pendente"}</span></td><td>{delivery.proofFile ? <a className="button-secondary" href={`/api/files/${delivery.proofFile.id}/download`}>Abrir</a> : "—"}</td>
        <td className="text-right"><Link className="button-secondary" href={`/terceirizados/${delivery.workerId}`}>Abrir prontuário</Link></td>
      </tr>) : <tr><td colSpan={7} className="empty">Nenhuma entrega registrada.</td></tr>}</tbody>
    </table></div>
  </>;
}
