import Link from "next/link";
import { Prisma } from "@prisma/client";
import { WorkerCreateForm } from "@/components/worker-create-form";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";
export default async function WorkersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const cpfDigits = query.replace(/\D/g, "");
  const where: Prisma.WorkerWhereInput = {
    ...(params.status === "active" ? { active: true } : params.status === "inactive" ? { active: false } : {}),
    ...(query ? { OR: [
      { name: { contains: query, mode: "insensitive" } },
      ...(cpfDigits.length >= 4 ? [{ cpfLast4: { equals: cpfDigits.slice(-4) } }] : []),
    ] } : {}),
  };
  const [workers, contracts, companies, roles] = await Promise.all([
    db.worker.findMany({
      where,
      include: {
        roleProfile: true, company: true,
        _count: { select: { documents: true, allocations: { where: { voidedAt: null } } } },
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
        <WorkerCreateForm
          companies={companies.map((company) => ({ id: company.id, label: company.tradeName ?? company.legalName }))}
          contracts={contracts.map((contract) => ({ id: contract.id, label: `${contract.number} · ${contract.title}` }))}
          roles={roles.map((role) => ({ id: role.id, label: role.name, contractId: role.contractId }))}
        />
      </section>
      <form className="toolbar">
        <input className="field" name="q" defaultValue={query} placeholder="Buscar por nome ou 4 últimos dígitos do CPF…" />
        <select className="select max-w-md" name="status" defaultValue={params.status ?? "active"}><option value="active">Somente ativos</option><option value="inactive">Somente desligados</option><option value="all">Todos</option></select>
        <button className="button-secondary">Filtrar</button>
      </form>
      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Terceirizado</th>
              <th>Empresa</th>
              <th>Função</th>
              <th>Documentos</th>
              <th>Entregas</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {workers.length ? (
              workers.map((w) => (
                <tr key={w.id}>
                  <td>
                    <Link className="material-link" href={`/terceirizados/${w.id}`}>{w.name}</Link>
                  </td>
                  <td>{w.company?.tradeName ?? w.company?.legalName ?? "—"}</td>
                  <td>{w.roleProfile?.name ?? "Sem função"}</td>
                  <td>{w._count.documents}</td>
                  <td>{w._count.allocations}</td>
                  <td><span className={`badge ${w.active ? "green" : "red"}`}>{w.active ? "Ativo" : "Desligado"}</span></td>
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
                <td colSpan={7} className="empty">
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
