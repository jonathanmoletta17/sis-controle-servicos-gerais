import Link from "next/link";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function ChecklistsPage() {
  const [roles, workers] = await Promise.all([
    db.roleProfile.findMany({ where: { active: true }, include: { requirements: { include: { product: true }, orderBy: { title: "asc" } }, _count: { select: { workers: true } } }, orderBy: { name: "asc" } }),
    db.worker.findMany({ where: { active: true }, include: { roleProfile: true, documents: true }, orderBy: { name: "asc" } }),
  ]);
  return <>
    <header className="page-header"><div><p className="eyebrow">Requisitos por função</p><h1>Checklists</h1>
      <p>Materiais, uniformes, EPIs e documentos vinculados a cada função conforme a planilha.</p></div><span className="badge green">{roles.length} funções</span></header>
    <section className="section-grid">
      <article><div className="section-title"><h2>Checklists por função</h2></div><div className="decision-list">
        {roles.map((role) => <details className="card decision" key={role.id}><summary><span><strong>{role.name}</strong><span className="muted text-xs"> · {role._count.workers} terceirizados</span></span><span className="badge">{role.requirements.length} itens</span></summary>
          <div className="data-table-wrap mt-4"><table><thead><tr><th>Requisito</th><th>Tipo</th><th>Quantidade</th></tr></thead><tbody>{role.requirements.map((requirement) => <tr key={requirement.id}><td>{requirement.title}</td><td>{kindLabel(requirement.kind)}</td><td>{requirement.quantity?.toString() ?? "—"} {requirement.unitCode ?? ""}</td></tr>)}</tbody></table></div>
        </details>)}
      </div></article>
      <article className="card"><div className="section-title"><h2>Prontuários ativos</h2><Link href="/terceirizados">Gerenciar →</Link></div><div className="decision-list">
        {workers.length ? workers.map((worker) => { const pending = worker.documents.filter((doc) => doc.state !== "VALID").length; return <Link className={pending ? "notice" : "notice success"} href={`/terceirizados/${worker.id}`} key={worker.id}><strong>{worker.name}</strong><br /><span className="text-xs">{worker.roleProfile?.name ?? "Sem função"} · {pending} documentos pendentes</span></Link>; }) : <div className="empty">Nenhum terceirizado cadastrado.</div>}
      </div></article>
    </section>
  </>;
}

function kindLabel(value: string) { return ({ PRODUCT: "Material", DOCUMENT: "Documento", TRAINING: "Treinamento" } as Record<string, string>)[value] ?? value; }
