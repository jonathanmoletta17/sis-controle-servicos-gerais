import Link from "next/link";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function PendingPage() {
  const [withoutPhoto, documents, unconfirmed] = await Promise.all([
    db.product.findMany({ where: { active: true, publicImageUrl: null }, orderBy: { name: "asc" }, take: 200 }),
    db.workerDocument.findMany({ where: { state: { not: "VALID" } }, include: { worker: true }, orderBy: { worker: { name: "asc" } }, take: 200 }),
    db.individualAllocation.findMany({ where: { receiptConfirmedAt: null }, include: { worker: true, product: true }, orderBy: { allocatedAt: "desc" }, take: 200 }),
  ]);
  return <>
    <header className="page-header"><div><p className="eyebrow">Acompanhamento operacional</p><h1>Pendências</h1>
      <p>Somente pendências concretas do controle de materiais e dos terceirizados.</p></div></header>
    <section className="grid-cards">
      <article className="card"><div className="metric-label">Materiais sem foto na fonte</div><div className="metric-value">{withoutPhoto.length}</div><div className="metric-foot">A planilha não contém imagem vinculada</div></article>
      <article className="card"><div className="metric-label">Documentos pendentes</div><div className="metric-value">{documents.length}</div><div className="metric-foot">Prontuários ainda não validados</div></article>
      <article className="card"><div className="metric-label">Recebimentos a confirmar</div><div className="metric-value">{unconfirmed.length}</div><div className="metric-foot">Entregas individuais sem confirmação</div></article>
    </section>
    <section className="section-grid">
      <article className="card"><div className="section-title"><h2>Recebimentos pendentes</h2><Link href="/entregas">Abrir entregas →</Link></div><div className="decision-list">{unconfirmed.length ? unconfirmed.map((item) => <Link className="notice" href={`/terceirizados/${item.workerId}`} key={item.id}><strong>{item.worker.name}</strong><br /><span className="text-xs">{item.product.name} · {item.quantity.toString()} {item.unitCode}</span></Link>) : <div className="empty">Nenhum recebimento pendente.</div>}</div></article>
      <article className="card"><div className="section-title"><h2>Fotos ausentes na fonte</h2><Link href="/materiais">Abrir materiais →</Link></div><div className="decision-list">{withoutPhoto.slice(0, 12).map((product) => <div className="notice" key={product.id}><strong>{product.name}</strong><br /><span className="text-xs">{product.sourceSheet} · linha {product.sourceRow}</span></div>)}</div></article>
    </section>
  </>;
}
