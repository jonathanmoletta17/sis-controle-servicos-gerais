import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintReportButton } from "@/components/print-report-button";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function WorkerReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const worker = await db.worker.findUnique({
    where: { id },
    include: {
      company: true,
      contract: true,
      roleProfile: { include: { requirements: { include: { product: true }, orderBy: { title: "asc" } } } },
      documents: { include: { requirement: true }, orderBy: { title: "asc" } },
      allocations: { where: { voidedAt: null }, include: { product: true }, orderBy: { allocatedAt: "desc" } },
    },
  });
  if (!worker) notFound();
  const delivered = new Set(worker.allocations.map((allocation) => allocation.productId));
  const requirements = worker.roleProfile?.requirements ?? [];
  const productRequirements = requirements.filter((requirement) => requirement.kind === "PRODUCT");
  const documents = worker.documents.filter((document) => !document.requirement || document.requirement.roleProfileId === worker.roleProfileId);
  const deliveredCount = productRequirements.filter((requirement) => requirement.productId && delivered.has(requirement.productId)).length;
  const validDocuments = documents.filter((document) => document.state === "VALID").length;
  return (
    <main className="report-shell">
      <div className="report-toolbar"><Link className="button-secondary" href={`/terceirizados/${worker.id}`}>← Voltar ao prontuário</Link><span>Relatório individual</span><PrintReportButton /></div>
      <article className="report-page">
        <header className="report-brand"><Image src="/identidade/governo-rs-horizontal.svg" width={310} height={74} alt="Governo do Rio Grande do Sul" priority /><p>Casa Civil · Fiscalização de Contratos Continuados</p><h1>Relatório de materiais e conformidade</h1></header>
        <section className="report-person"><h2>Dados do terceirizado</h2><div className="report-data-grid">
          <div><span>Nome</span><strong>{worker.name}</strong></div><div><span>CPF</span><strong>***.***.***-{worker.cpfLast4 ?? "**"}</strong></div>
          <div><span>Função</span><strong>{worker.roleProfile?.name ?? "—"}</strong></div><div><span>Empresa</span><strong>{worker.company?.tradeName ?? worker.company?.legalName ?? "—"}</strong></div>
          <div><span>Contrato</span><strong>{worker.contract.number}</strong></div><div><span>Admissão</span><strong>{worker.startsAt?.toLocaleDateString("pt-BR") ?? "—"}</strong></div>
          <div><span>Status</span><strong>{worker.active ? "Ativo" : `Desligado${worker.endsAt ? ` em ${worker.endsAt.toLocaleDateString("pt-BR")}` : ""}`}</strong></div><div><span>Gerado em</span><strong>{new Date().toLocaleString("pt-BR")}</strong></div>
        </div>{worker.notes && <p className="report-notes"><strong>Observações:</strong> {worker.notes}</p>}</section>
        <section className="report-summary"><div><span>Materiais entregues</span><strong>{deliveredCount}/{productRequirements.length}</strong></div><div><span>Documentos válidos</span><strong>{validDocuments}/{documents.length}</strong></div><div><span>Entregas registradas</span><strong>{worker.allocations.length}</strong></div></section>
        <ReportTable title="Checklist de materiais" headers={["Situação", "Material", "Previsto", "Última entrega"]} rows={productRequirements.map((requirement) => {
          const last = worker.allocations.find((allocation) => allocation.productId === requirement.productId);
          return [requirement.productId && delivered.has(requirement.productId) ? "✓ Entregue" : "○ Pendente", requirement.title, `${requirement.quantity?.toString() ?? "—"} ${requirement.unitCode ?? ""}`, last?.allocatedAt.toLocaleDateString("pt-BR") ?? "—"];
        })} />
        <ReportTable title="Checklist documental" headers={["Estado", "Documento", "Validade"]} rows={documents.map((document) => [document.state, document.title, document.expiresAt?.toLocaleDateString("pt-BR") ?? "—"])} />
        <ReportTable title="Histórico de entregas" headers={["Data", "Material", "Quantidade", "Recebimento"]} rows={worker.allocations.map((allocation) => [allocation.allocatedAt.toLocaleDateString("pt-BR"), allocation.product.name, `${allocation.quantity.toString()} ${allocation.unitCode}`, allocation.receiptConfirmedAt ? "Confirmado" : "Pendente"])} />
        <footer className="report-footer">Documento gerado pelo SIS Serviços Gerais · dados sujeitos à conferência da fiscalização.</footer>
      </article>
    </main>
  );
}

function ReportTable({ title, headers, rows }: { title: string; headers: string[]; rows: string[][] }) {
  return <section className="report-section"><h2>{title}</h2>{rows.length ? <table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={`${title}-${index}`}>{row.map((cell, cellIndex) => <td key={`${index}-${cellIndex}`}>{cell}</td>)}</tr>)}</tbody></table> : <p className="muted">Nenhum registro.</p>}</section>;
}
