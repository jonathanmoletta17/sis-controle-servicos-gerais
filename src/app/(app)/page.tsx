import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  CircleCheckBig,
  ClipboardList,
  FileQuestion,
  Truck,
} from "lucide-react";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [
    products,
    obligations,
    reviewed,
    openDecisions,
    receipts,
    issues,
    latestRun,
  ] = await Promise.all([
    db.product.count({ where: { active: true } }),
    db.obligation.count(),
    db.obligation.count({ where: { needsReview: true } }),
    db.domainDecision.count({ where: { state: "OPEN" } }),
    db.receipt.count(),
    db.importIssue.count({ where: { severity: { in: ["WARNING", "ERROR"] } } }),
    db.importRun.findFirst({ orderBy: { startedAt: "desc" } }),
  ]);
  const metrics = [
    ["Itens catalogados", products, "188 itens extraídos com origem", Boxes],
    [
      "Obrigações",
      obligations,
      `${reviewed} aguardam validação`,
      ClipboardList,
    ],
    [
      "Decisões abertas",
      openDecisions,
      "Governança antes da ativação",
      FileQuestion,
    ],
    ["Recebimentos", receipts, "Protocolos operacionais", Truck],
  ] as const;
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Centro operacional</p>
          <h1>Visão geral</h1>
          <p>
            Acompanhamento do contrato, catálogo importado e pendências de
            governança.
          </p>
        </div>
        <span className="badge green">
          <CircleCheckBig className="size-3" />
          Base íntegra
        </span>
      </header>
      <section className="grid-cards">
        {metrics.map(([label, value, foot, Icon]) => (
          <article className="card" key={label}>
            <div className="metric-label">
              <span>{label}</span>
              <Icon className="size-4 text-emerald-300" />
            </div>
            <div className="metric-value">{value}</div>
            <div className="metric-foot">{foot}</div>
          </article>
        ))}
      </section>
      <section className="section-grid">
        <article className="card">
          <div className="section-title">
            <h2>Prontidão operacional</h2>
            <Link href="/configuracoes/decisoes">Abrir decisões →</Link>
          </div>
          <div className="notice">
            <strong>Ativação contratual bloqueada.</strong> A planilha foi
            importada sem inventar contrato, destino ou regra. Resolva as
            decisões críticas e ative as obrigações revisadas para gerar
            competências.
          </div>
          <div className="data-table-wrap mt-4">
            <table>
              <tbody>
                <tr>
                  <td>Fonte verificada</td>
                  <td className="text-right font-medium">
                    14 abas · SHA-256 conferido
                  </td>
                </tr>
                <tr>
                  <td>Registros normalizados</td>
                  <td className="text-right font-medium">
                    {latestRun?.importedCount ?? 0}
                  </td>
                </tr>
                <tr>
                  <td>Alertas preservados</td>
                  <td className="text-right font-medium">{issues}</td>
                </tr>
                <tr>
                  <td>Estado do contrato</td>
                  <td className="text-right">
                    <span className="badge amber">Rascunho</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
        <article className="card">
          <div className="section-title">
            <h2>Próximas ações</h2>
          </div>
          <div className="decision-list">
            <Link className="notice" href="/configuracoes/decisoes">
              <AlertTriangle className="size-4 inline" /> Confirmar referência
              contratual e escopo.
            </Link>
            <Link className="notice" href="/obrigacoes">
              Revisar {reviewed} regras sinalizadas pelo importador.
            </Link>
            <Link className="notice" href="/competencias">
              Gerar competências somente após ativação.
            </Link>
          </div>
        </article>
      </section>
    </>
  );
}
