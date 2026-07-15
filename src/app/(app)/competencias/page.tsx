import { CalendarRange } from "lucide-react";
import { generateCompetences } from "@/modules/competence/application/actions";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function CompetencesPage({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; mes?: string }>;
}) {
  const params = await searchParams;
  const today = new Date();
  const year = Number(params.ano) || today.getFullYear();
  const month = Number(params.mes) || today.getMonth() + 1;
  const [rows, activeRules] = await Promise.all([
    db.competence.findMany({
      where: { referenceYear: year, referenceMonth: month },
      include: {
        obligation: {
          include: { product: true, roleProfile: true, location: true },
        },
      },
      orderBy: { dueAt: "asc" },
      take: 300,
    }),
    db.obligation.count({ where: { state: "ACTIVE", needsReview: false } }),
  ]);
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Calendário contratual</p>
          <h1>Competências</h1>
          <p>Agenda gerada apenas a partir de obrigações ativas e revisadas.</p>
        </div>
        <form action={generateCompetences} className="actions">
          <input type="hidden" name="year" value={year} />
          <input type="hidden" name="month" value={month} />
          <button className="button-primary" disabled={!activeRules}>
            <CalendarRange className="size-4" />
            Gerar {month}/{year}
          </button>
        </form>
      </header>
      {!activeRules && (
        <div className="notice mb-8">
          Nenhuma obrigação ativa. Confirme o contrato e valide as regras antes
          de gerar agenda.
        </div>
      )}
      <form className="toolbar">
        <select className="select max-w-md" name="mes" defaultValue={month}>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {String(i + 1).padStart(2, "0")}
            </option>
          ))}
        </select>
        <input className="field" type="number" name="ano" defaultValue={year} />
        <button className="button-secondary">Consultar</button>
      </form>
      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Obrigação</th>
              <th>Competência</th>
              <th>Devido</th>
              <th>Aceito</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.obligation.product.name}</strong>
                    <div className="muted text-xs">
                      {row.obligation.roleProfile?.name ??
                        row.obligation.location?.name ??
                        row.obligation.scopeType}
                    </div>
                  </td>
                  <td>
                    {String(row.referenceMonth).padStart(2, "0")}/
                    {row.referenceYear}
                  </td>
                  <td>
                    {row.quantityDue.toString()} {row.obligation.unitCode}
                  </td>
                  <td>{row.quantityAccepted.toString()}</td>
                  <td>
                    <span
                      className={`badge ${row.state === "FULFILLED" ? "green" : row.state === "OVERDUE" ? "red" : "amber"}`}
                    >
                      {row.state}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="empty">
                  Nenhuma competência gerada neste período.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
