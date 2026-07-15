import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { User } from "lucide-react";
import { ProductPreviewButton } from "@/components/product-preview";
import { WorkerManagementPanel } from "@/components/worker-management-panel";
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
      company: true,
      roleProfile: true,
      documents: {
        include: { requirement: true, file: true },
        orderBy: { title: "asc" },
      },
      allocations: {
        where: { voidedAt: null },
        include: { product: true, proofFile: true },
        orderBy: { allocatedAt: "desc" },
      },
    },
  });
  if (!worker) notFound();
  const [products, companies, roles, productRequirements, audits] = await Promise.all([
    db.product.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.company.findMany({ where: { active: true }, orderBy: { legalName: "asc" } }),
    db.roleProfile.findMany({
      where: { active: true, OR: [{ contractId: worker.contractId }, { contractId: null }] },
      orderBy: { name: "asc" },
    }),
    worker.roleProfileId ? db.roleRequirement.findMany({
      where: { roleProfileId: worker.roleProfileId, kind: "PRODUCT", productId: { not: null } },
      include: { product: true },
      orderBy: { title: "asc" },
    }) : Promise.resolve([]),
    db.auditLog.findMany({
      where: { entityType: "Worker", entityId: worker.id },
      include: { actor: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);
  const currentDocuments = worker.documents.filter(
    (document) => !document.requirement || document.requirement.roleProfileId === worker.roleProfileId,
  );
  const deliveredProducts = new Set(worker.allocations.map((allocation) => allocation.productId));
  const validDocuments = currentDocuments.filter((document) => document.state === "VALID").length;
  return (
    <>
      <header className="page-header">
        <div className="worker-name-cell">
          {worker.photoFileId ? (
            <Image className="worker-avatar profile-avatar" src={`/api/files/${worker.photoFileId}/download`} alt="" width={56} height={56} unoptimized />
          ) : (
            <span className="worker-avatar-placeholder profile-avatar"><User className="size-6" /></span>
          )}
          <div>
            <p className="eyebrow">Prontuário do terceirizado</p>
            <h1>{worker.name}</h1>
            <p>
              {worker.roleProfile?.name ?? "Sem função"} ·{" "}
              {worker.contract.number}
            </p>
          </div>
        </div>
        <div className="actions"><Link className="button-secondary" href="/terceirizados">← Voltar</Link><Link className="button-secondary" href={`/relatorio/${worker.id}`} target="_blank">Gerar relatório</Link><span className={`badge ${worker.active ? "green" : "red"}`}>{worker.active ? "Ativo" : "Desligado"}</span></div>
      </header>
      {!worker.active && <div className="notice error mb-8"><strong>Terceirizado desligado{worker.endsAt ? ` em ${worker.endsAt.toLocaleDateString("pt-BR")}` : ""}.</strong><br />Novas entregas ficam bloqueadas; todo o histórico permanece disponível.</div>}
      <section className="grid-cards mb-8">
        <article className="card"><div className="metric-label">CPF protegido</div><div className="profile-value">Final {worker.cpfLast4 ?? "—"}</div><div className="metric-foot">Número completo não é exibido</div></article>
        <article className="card"><div className="metric-label">Admissão</div><div className="profile-value">{worker.startsAt?.toLocaleDateString("pt-BR") ?? "—"}</div><div className="metric-foot">{worker.company?.tradeName ?? worker.company?.legalName ?? "Sem empresa"}</div></article>
        <article className="card"><div className="metric-label">Documentos válidos</div><div className="profile-value">{validDocuments}/{currentDocuments.length}</div><div className="metric-foot">Checklist da função atual</div></article>
        <article className="card"><div className="metric-label">Entregas registradas</div><div className="profile-value">{worker.allocations.length}</div><div className="metric-foot">Histórico individual preservado</div></article>
      </section>
      <article className="card mb-8">
        <div className="section-title"><h2>Checklist de materiais da função</h2><span className="badge green">{productRequirements.filter((requirement) => requirement.productId && deliveredProducts.has(requirement.productId)).length}/{productRequirements.length} entregues</span></div>
        {productRequirements.length ? <div className="data-table-wrap"><table><thead><tr><th>Material</th><th>Quantidade prevista</th><th>Situação</th></tr></thead><tbody>{productRequirements.map((requirement) => {
          const delivered = !!requirement.productId && deliveredProducts.has(requirement.productId);
          return <tr key={requirement.id}><td>{requirement.product ? <ProductPreviewButton product={{ id: requirement.product.id, name: requirement.product.name, classLabel: classLabel(requirement.product.class), unitCode: requirement.product.unitCode, specification: requirement.product.specification, packaging: requirement.product.packaging, publicImageUrl: requirement.product.publicImageUrl, sourceSheet: requirement.product.sourceSheet, sourceRow: requirement.product.sourceRow }}>{requirement.title}</ProductPreviewButton> : requirement.title}</td><td>{requirement.quantity?.toString() ?? "—"} {requirement.unitCode ?? ""}</td><td><span className={`badge ${delivered ? "green" : "amber"}`}>{delivered ? "Entregue" : "Pendente"}</span></td></tr>;
        })}</tbody></table></div> : <div className="empty">A função atual não possui materiais vinculados na fonte.</div>}
      </article>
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
                {currentDocuments.map((doc) => (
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
          {worker.active && products.length ? (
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
              {worker.active ? "Nenhum material ativo no catálogo." : "Reative o terceirizado para registrar uma nova entrega."}
            </div>
          )}
          <div className="decision-list mt-4">
            {worker.allocations.map((a) => (
              <div className="notice success" key={a.id}>
                <ProductPreviewButton product={{ id: a.product.id, name: a.product.name, classLabel: classLabel(a.product.class), unitCode: a.product.unitCode, specification: a.product.specification, packaging: a.product.packaging, publicImageUrl: a.product.publicImageUrl, sourceSheet: a.product.sourceSheet, sourceRow: a.product.sourceRow }}>{a.product.name}</ProductPreviewButton> · {a.quantity.toString()}{" "}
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
      <section className="mt-4">
        <div className="section-title"><h2>Gestão do cadastro</h2></div>
        <WorkerManagementPanel
          worker={{ id: worker.id, name: worker.name, active: worker.active, companyId: worker.companyId, roleProfileId: worker.roleProfileId, startsAt: worker.startsAt?.toISOString() ?? null, notes: worker.notes }}
          companies={companies.map((company) => ({ id: company.id, label: company.tradeName ?? company.legalName }))}
          roles={roles.map((role) => ({ id: role.id, label: role.name }))}
        />
      </section>
      <article className="card mt-4">
        <div className="section-title"><h2>Histórico auditável</h2><span className="badge">{audits.length} eventos</span></div>
        {audits.length ? <div className="timeline">{audits.map((audit) => <div className="timeline-item" key={audit.id}><span className={`badge ${audit.action === "DEACTIVATE" ? "red" : audit.action === "REACTIVATE" ? "green" : ""}`}>{audit.action}</span><div><strong>{audit.reason ?? "Registro do sistema"}</strong><br /><span className="muted text-xs">{audit.createdAt.toLocaleString("pt-BR")} · {audit.actor?.name ?? "sistema"}</span></div></div>)}</div> : <div className="empty">Nenhum evento de auditoria.</div>}
      </article>
    </>
  );
}

function classLabel(value: string) { return ({ CONSUMABLE: "Consumo", UTENSIL: "Utensílio", MACHINE: "Máquina", EQUIPMENT: "Equipamento", PPE: "EPI", UNIFORM: "Uniforme" } as Record<string, string>)[value] ?? value; }
