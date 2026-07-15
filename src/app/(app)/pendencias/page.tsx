import Link from "next/link";
import { ProductPreviewButton } from "@/components/product-preview";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function PendingPage({ searchParams }: { searchParams: Promise<{ roleId?: string }> }) {
  const params = await searchParams;
  const roles = await db.roleProfile.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  const selectedRoleId = params.roleId ?? roles[0]?.id;
  const [withoutPhoto, documents, unconfirmed, selectedRole, roleWorkers] = await Promise.all([
    db.product.findMany({ where: { active: true, publicImageUrl: null }, orderBy: { name: "asc" }, take: 200 }),
    db.workerDocument.findMany({ where: { state: { not: "VALID" } }, include: { worker: true }, orderBy: { worker: { name: "asc" } }, take: 200 }),
    db.individualAllocation.findMany({ where: { receiptConfirmedAt: null, voidedAt: null }, include: { worker: true, product: true }, orderBy: { allocatedAt: "desc" }, take: 200 }),
    selectedRoleId ? db.roleProfile.findUnique({ where: { id: selectedRoleId }, include: { requirements: { where: { kind: "PRODUCT", productId: { not: null } }, include: { product: true }, orderBy: { title: "asc" } } } }) : Promise.resolve(null),
    selectedRoleId ? db.worker.findMany({ where: { active: true, roleProfileId: selectedRoleId }, include: { allocations: { where: { voidedAt: null }, select: { productId: true } } }, orderBy: { name: "asc" } }) : Promise.resolve([]),
  ]);
  return <>
    <header className="page-header"><div><p className="eyebrow">Acompanhamento operacional</p><h1>Pendências</h1>
      <p>Somente pendências concretas do controle de materiais e dos terceirizados.</p></div></header>
    <section className="grid-cards">
      <article className="card"><div className="metric-label">Materiais sem foto na fonte</div><div className="metric-value">{withoutPhoto.length}</div><div className="metric-foot">A planilha não contém imagem vinculada</div></article>
      <article className="card"><div className="metric-label">Documentos pendentes</div><div className="metric-value">{documents.length}</div><div className="metric-foot">Prontuários ainda não validados</div></article>
      <article className="card"><div className="metric-label">Recebimentos a confirmar</div><div className="metric-value">{unconfirmed.length}</div><div className="metric-foot">Entregas individuais sem confirmação</div></article>
    </section>
    <article className="card mb-8">
      <div className="section-title"><div><h2>Matriz de materiais por função</h2><p className="muted text-xs">Compare o que cada terceirizado da função já recebeu.</p></div></div>
      <form className="toolbar"><select className="select max-w-md" name="roleId" defaultValue={selectedRoleId}>{roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</select><button className="button-secondary">Abrir matriz</button></form>
      {selectedRole && roleWorkers.length ? <div className="data-table-wrap matrix-table"><table><thead><tr><th>Material</th>{roleWorkers.map((worker) => {
        const deliveredIds = new Set(worker.allocations.map((allocation) => allocation.productId));
        const completed = selectedRole.requirements.filter((requirement) => requirement.productId && deliveredIds.has(requirement.productId)).length;
        const percentage = selectedRole.requirements.length ? Math.round((completed / selectedRole.requirements.length) * 100) : 0;
        return <th key={worker.id}><Link href={`/terceirizados/${worker.id}`}>{worker.name}<br /><span className="muted">{percentage}%</span></Link></th>;
      })}</tr></thead><tbody>{selectedRole.requirements.map((requirement) => <tr key={requirement.id}><td>{requirement.product ? <ProductPreviewButton product={{ id: requirement.product.id, name: requirement.product.name, classLabel: classLabel(requirement.product.class), unitCode: requirement.product.unitCode, specification: requirement.product.specification, packaging: requirement.product.packaging, publicImageUrl: requirement.product.publicImageUrl, sourceSheet: requirement.product.sourceSheet, sourceRow: requirement.product.sourceRow }}>{requirement.title}</ProductPreviewButton> : requirement.title}</td>{roleWorkers.map((worker) => {
        const delivered = !!requirement.productId && worker.allocations.some((allocation) => allocation.productId === requirement.productId);
        return <td className={delivered ? "matrix-done" : "matrix-pending"} key={worker.id}><span aria-label={delivered ? "Entregue" : "Pendente"}>{delivered ? "✓" : "○"}</span></td>;
      })}</tr>)}</tbody></table></div> : <div className="empty">{selectedRole ? "Nenhum terceirizado ativo nesta função." : "Nenhuma função cadastrada."}</div>}
    </article>
    <section className="section-grid">
      <article className="card"><div className="section-title"><h2>Recebimentos pendentes</h2><Link href="/entregas">Abrir entregas →</Link></div><div className="decision-list">{unconfirmed.length ? unconfirmed.map((item) => <Link className="notice" href={`/terceirizados/${item.workerId}`} key={item.id}><strong>{item.worker.name}</strong><br /><span className="text-xs">{item.product.name} · {item.quantity.toString()} {item.unitCode}</span></Link>) : <div className="empty">Nenhum recebimento pendente.</div>}</div></article>
      <article className="card"><div className="section-title"><h2>Fotos ausentes na fonte</h2><Link href="/materiais">Abrir materiais →</Link></div><div className="decision-list">{withoutPhoto.slice(0, 12).map((product) => <div className="notice" key={product.id}><strong>{product.name}</strong><br /><span className="text-xs">{product.sourceSheet} · linha {product.sourceRow}</span></div>)}</div></article>
    </section>
  </>;
}

function classLabel(value: string) { return ({ CONSUMABLE: "Consumo", UTENSIL: "Utensílio", MACHINE: "Máquina", EQUIPMENT: "Equipamento", PPE: "EPI", UNIFORM: "Uniforme" } as Record<string, string>)[value] ?? value; }
