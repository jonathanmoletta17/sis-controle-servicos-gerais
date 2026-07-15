import Link from "next/link";
import { ProductPreviewButton } from "@/components/product-preview";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function ChecklistsPage() {
  const [roles, workers] = await Promise.all([
    db.roleProfile.findMany({ where: { active: true }, include: { requirements: { include: { product: true }, orderBy: { title: "asc" } }, _count: { select: { workers: true } } }, orderBy: { name: "asc" } }),
    db.worker.findMany({ where: { active: true }, include: { roleProfile: { include: { requirements: true } }, documents: true, allocations: { where: { voidedAt: null }, select: { productId: true } } }, orderBy: { name: "asc" } }),
  ]);
  return <>
    <header className="page-header"><div><p className="eyebrow">Requisitos por função</p><h1>Checklists</h1>
      <p>Materiais, uniformes, EPIs e documentos vinculados a cada função conforme a planilha.</p></div><span className="badge green">{roles.length} funções</span></header>
    <section className="section-grid">
      <article><div className="section-title"><h2>Checklists por função</h2></div><div className="decision-list">
        {roles.map((role) => <details className="card decision" key={role.id}><summary><span><strong>{role.name}</strong><span className="muted text-xs"> · {role._count.workers} terceirizados</span></span><span className="badge">{role.requirements.length} itens</span></summary>
          <div className="data-table-wrap mt-4"><table><thead><tr><th>Requisito</th><th>Tipo</th><th>Quantidade</th></tr></thead><tbody>{role.requirements.map((requirement) => <tr key={requirement.id}><td>{requirement.product ? <ProductPreviewButton product={{ id: requirement.product.id, name: requirement.product.name, classLabel: classLabel(requirement.product.class), unitCode: requirement.product.unitCode, specification: requirement.product.specification, packaging: requirement.product.packaging, publicImageUrl: requirement.product.publicImageUrl, sourceSheet: requirement.product.sourceSheet, sourceRow: requirement.product.sourceRow }}>{requirement.title}</ProductPreviewButton> : requirement.title}</td><td>{kindLabel(requirement.kind)}</td><td>{requirement.quantity?.toString() ?? "—"} {requirement.unitCode ?? ""}</td></tr>)}</tbody></table></div>
        </details>)}
      </div></article>
      <article className="card"><div className="section-title"><h2>Prontuários ativos</h2><Link href="/terceirizados">Gerenciar →</Link></div><div className="decision-list">
        {workers.length ? workers.map((worker) => {
          const documentRequirements = worker.roleProfile?.requirements.filter((requirement) => requirement.kind !== "PRODUCT") ?? [];
          const currentRequirementIds = new Set(documentRequirements.map((requirement) => requirement.id));
          const validDocuments = worker.documents.filter((document) => document.requirementId && currentRequirementIds.has(document.requirementId) && document.state === "VALID").length;
          const productRequirements = worker.roleProfile?.requirements.filter((requirement) => requirement.kind === "PRODUCT") ?? [];
          const deliveredIds = new Set(worker.allocations.map((allocation) => allocation.productId));
          const deliveredProducts = productRequirements.filter((requirement) => requirement.productId && deliveredIds.has(requirement.productId)).length;
          const total = documentRequirements.length + productRequirements.length;
          const completed = validDocuments + deliveredProducts;
          const percentage = total ? Math.round((completed / total) * 100) : 0;
          return <Link className={percentage === 100 ? "notice success" : "notice"} href={`/terceirizados/${worker.id}`} key={worker.id}><span className="progress-heading"><strong>{worker.name}</strong><strong>{percentage}%</strong></span><span className="progress-track"><span style={{ width: `${percentage}%` }} /></span><span className="text-xs">{worker.roleProfile?.name ?? "Sem função"} · {deliveredProducts}/{productRequirements.length} materiais · {validDocuments}/{documentRequirements.length} documentos</span></Link>;
        }) : <div className="empty">Nenhum terceirizado cadastrado.</div>}
      </div></article>
    </section>
  </>;
}

function kindLabel(value: string) { return ({ PRODUCT: "Material", DOCUMENT: "Documento", TRAINING: "Treinamento" } as Record<string, string>)[value] ?? value; }
function classLabel(value: string) { return ({ CONSUMABLE: "Consumo", UTENSIL: "Utensílio", MACHINE: "Máquina", EQUIPMENT: "Equipamento", PPE: "EPI", UNIFORM: "Uniforme" } as Record<string, string>)[value] ?? value; }
