import Link from "next/link";
import { createWorker } from "@/modules/workforce/application/actions";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";
export default async function WorkersPage() {
  const [workers, contracts, companies, roles] = await Promise.all([
    db.worker.findMany({
      include: {
        roleProfile: true, company: true,
        _count: { select: { documents: true, allocations: true } },
      },
      orderBy: { name: "asc" },
    }),
    db.contract.findMany({ orderBy: { title: "asc" } }),
    db.company.findMany({ where: { active: true }, orderBy: { legalName: "asc" } }),
    db.roleProfile.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Cadastro individual</p>
          <h1>Terceirizados</h1>
          <p>
            Cadastro completo, função, empresa, checklist e histórico de materiais recebidos por pessoa.
          </p>
        </div>
        <span className="badge green">{workers.filter((worker) => worker.active).length} ativos</span>
      </header>
      <section className="card mb-8">
        <div className="section-title">
          <h2>Novo terceirizado</h2>
        </div>
        <form action={createWorker} className="form-grid">
          <label className="field-label">
            Nome completo
            <input className="field" name="name" required minLength={3} />
          </label>
          <label className="field-label">CPF
            <input className="field" name="cpf" required inputMode="numeric" placeholder="000.000.000-00" />
          </label>
          <label className="field-label">Empresa
            <select className="select" name="companyId" required>{companies.map((c) => <option value={c.id} key={c.id}>{c.tradeName ?? c.legalName}</option>)}</select>
          </label>
          <label className="field-label">
            Contrato
            <select className="select" name="contractId" required>
              {contracts.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.number} · {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Função
            <select className="select" name="roleProfileId" required>
              {roles.map((r) => (
                <option value={r.id} key={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field-label">Data de admissão
            <input className="field" name="startsAt" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} />
          </label>
          <label className="field-label wide">Observações
            <textarea className="textarea" name="notes" rows={2} />
          </label>
          <div className="wide">
            <button className="button-primary">
              Cadastrar e gerar checklist
            </button>
          </div>
        </form>
      </section>
      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Terceirizado</th>
              <th>Empresa</th>
              <th>Função</th>
              <th>Documentos</th>
              <th>Entregas</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {workers.length ? (
              workers.map((w) => (
                <tr key={w.id}>
                  <td>
                    <strong>{w.name}</strong>
                  </td>
                  <td>{w.company?.tradeName ?? w.company?.legalName ?? "—"}</td>
                  <td>{w.roleProfile?.name ?? "Sem função"}</td>
                  <td>{w._count.documents}</td>
                  <td>{w._count.allocations}</td>
                  <td className="text-right">
                    <Link
                      className="button-secondary"
                      href={`/terceirizados/${w.id}`}
                    >
                      Abrir prontuário
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="empty">
                  Nenhum terceirizado cadastrado. A planilha fornece modelos em branco, sem nomes reais.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
