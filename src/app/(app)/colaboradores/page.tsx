import Link from "next/link";
import { createWorker } from "@/modules/workforce/application/actions";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";
export default async function WorkersPage() {
  const [workers, contracts, roles] = await Promise.all([
    db.worker.findMany({
      include: {
        roleProfile: true,
        _count: { select: { documents: true, allocations: true } },
      },
      orderBy: { name: "asc" },
    }),
    db.contract.findMany({ orderBy: { title: "asc" } }),
    db.roleProfile.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Conformidade individual</p>
          <h1>Colaboradores</h1>
          <p>
            Vínculo por função, documentação exigida e histórico de uniforme/EPI
            sem armazenar CPF em claro.
          </p>
        </div>
        <span className="badge green">{workers.length} ativos</span>
      </header>
      <section className="card mb-8">
        <div className="section-title">
          <h2>Novo colaborador</h2>
        </div>
        <form action={createWorker} className="form-grid">
          <label className="field-label wide">
            Nome completo
            <input className="field" name="name" required minLength={3} />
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
              <th>Colaborador</th>
              <th>Função</th>
              <th>Documentos</th>
              <th>Alocações</th>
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
                  <td>{w.roleProfile?.name ?? "Sem função"}</td>
                  <td>{w._count.documents}</td>
                  <td>{w._count.allocations}</td>
                  <td className="text-right">
                    <Link
                      className="button-secondary"
                      href={`/colaboradores/${w.id}`}
                    >
                      Abrir prontuário
                    </Link>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="empty">
                  Nenhum colaborador cadastrado. A planilha não forneceu nomes.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
