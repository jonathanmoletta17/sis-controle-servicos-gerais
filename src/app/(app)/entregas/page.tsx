import Link from "next/link";
import { Prisma } from "@prisma/client";
import { ProductPreviewButton } from "@/components/product-preview";
import { allocateProduct, confirmDelivery, voidDelivery } from "@/modules/workforce/application/actions";
import { db } from "@/shared/infrastructure/db";
import { requireSession } from "@/shared/auth/dal";

export const dynamic = "force-dynamic";

export default async function DeliveriesPage({ searchParams }: { searchParams: Promise<{ workerId?: string; roleId?: string; status?: string; from?: string; to?: string }> }) {
  const params = await searchParams;
  const query = new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))).toString();
  const currentPath = query ? `/entregas?${query}` : "/entregas";
  const session = await requireSession();
  const allocatedAt: Prisma.DateTimeFilter = {};
  if (params.from) allocatedAt.gte = new Date(`${params.from}T00:00:00Z`);
  if (params.to) allocatedAt.lte = new Date(`${params.to}T23:59:59Z`);
  const where: Prisma.IndividualAllocationWhereInput = {
    ...(params.workerId ? { workerId: params.workerId } : {}),
    ...(params.roleId ? { worker: { roleProfileId: params.roleId } } : {}),
    ...(params.status === "confirmed" ? { receiptConfirmedAt: { not: null } } : params.status === "pending" ? { receiptConfirmedAt: null } : {}),
    ...(params.status === "voided" ? { voidedAt: { not: null } } : { voidedAt: null }),
    ...(Object.keys(allocatedAt).length ? { allocatedAt } : {}),
  };
  const [workers, products, deliveries, roles] = await Promise.all([
    db.worker.findMany({ where: { active: true }, include: { roleProfile: true }, orderBy: { name: "asc" } }),
    db.product.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.individualAllocation.findMany({ where, include: { worker: true, product: true, proofFile: true }, orderBy: { allocatedAt: "desc" }, take: 300 }),
    db.roleProfile.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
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
    <form key={currentPath} className="toolbar card compact-card">
      <select className="select" name="roleId" defaultValue={params.roleId ?? ""}><option value="">Todas as funções</option>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select>
      <select className="select" name="workerId" defaultValue={params.workerId ?? ""}><option value="">Todos os terceirizados</option>{workers.map((worker) => <option key={worker.id} value={worker.id}>{worker.name}</option>)}</select>
      <select className="select" name="status" defaultValue={params.status ?? ""}><option value="">Todos os recebimentos válidos</option><option value="confirmed">Confirmados</option><option value="pending">Pendentes</option><option value="voided">Cancelados</option></select>
      <input className="field" name="from" type="date" defaultValue={params.from} aria-label="Data inicial" />
      <input className="field" name="to" type="date" defaultValue={params.to} aria-label="Data final" />
      <button className="button-secondary">Aplicar filtros</button>
    </form>
    <div className="data-table-wrap"><table><thead><tr><th>Data</th><th>Terceirizado</th><th>Material</th><th>Quantidade</th><th>Recebimento</th><th>Comprovante</th><th></th></tr></thead>
      <tbody>{deliveries.length ? deliveries.map((delivery) => <tr key={delivery.id} className={delivery.voidedAt ? "voided-row" : ""}>
        <td>{delivery.allocatedAt.toLocaleDateString("pt-BR")}</td><td><strong>{delivery.worker.name}</strong></td><td><ProductPreviewButton product={{ id: delivery.product.id, name: delivery.product.name, classLabel: classLabel(delivery.product.class), unitCode: delivery.product.unitCode, specification: delivery.product.specification, packaging: delivery.product.packaging, publicImageUrl: delivery.product.publicImageUrl, sourceSheet: delivery.product.sourceSheet, sourceRow: delivery.product.sourceRow }}>{delivery.product.name}</ProductPreviewButton></td>
        <td>{delivery.quantity.toString()} {delivery.unitCode}</td><td>{delivery.voidedAt ? <span className="badge red">Cancelado</span> : delivery.receiptConfirmedAt ? <span className="badge green">Confirmado</span> : <form action={confirmDelivery}><input type="hidden" name="id" value={delivery.id} /><input type="hidden" name="returnTo" value={currentPath} /><button className="button-secondary">Confirmar</button></form>}</td><td>{delivery.proofFile ? <a className="button-secondary" href={`/api/files/${delivery.proofFile.id}/download`}>Abrir</a> : "—"}</td>
        <td className="text-right"><div className="row-actions"><Link className="button-secondary" href={`/terceirizados/${delivery.workerId}`}>Prontuário</Link>{!delivery.voidedAt && ["ADMIN", "FISCAL"].includes(session.user.role) && <details className="inline-details"><summary className="button-secondary button-danger">Cancelar</summary><form action={voidDelivery}><input type="hidden" name="id" value={delivery.id} /><input type="hidden" name="returnTo" value={currentPath} /><input className="field" name="reason" required minLength={3} maxLength={500} placeholder="Motivo obrigatório" /><button className="button-secondary button-danger">Confirmar cancelamento</button></form></details>}</div>{delivery.voidReason && <span className="muted text-xs">{delivery.voidReason}</span>}</td>
      </tr>) : <tr><td colSpan={7} className="empty">Nenhuma entrega registrada.</td></tr>}</tbody>
    </table></div>
  </>;
}

function classLabel(value: string) { return ({ CONSUMABLE: "Consumo", UTENSIL: "Utensílio", MACHINE: "Máquina", EQUIPMENT: "Equipamento", PPE: "EPI", UNIFORM: "Uniforme" } as Record<string, string>)[value] ?? value; }
