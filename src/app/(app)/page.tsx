import Link from "next/link";
import { Camera, Package, Truck, Users } from "lucide-react";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [products, withPhoto, workers, activeWorkers, deliveries, recent, categories] = await Promise.all([
    db.product.count({ where: { active: true } }),
    db.product.count({ where: { active: true, publicImageUrl: { not: null } } }),
    db.worker.count(),
    db.worker.count({ where: { active: true } }),
    db.individualAllocation.count({ where: { voidedAt: null } }),
    db.individualAllocation.findMany({
      where: { voidedAt: null },
      include: { worker: true, product: true },
      orderBy: { allocatedAt: "desc" },
      take: 6,
    }),
    db.product.groupBy({ by: ["class"], where: { active: true }, _count: true, orderBy: { class: "asc" } }),
  ]);
  const metrics = [
    ["Materiais catalogados", products, "Todos os registros da planilha", Package],
    ["Materiais com foto", withPhoto, `${products - withPhoto} sem foto na fonte`, Camera],
    ["Terceirizados", activeWorkers, `${workers} cadastrados no total`, Users],
    ["Entregas individuais", deliveries, "Histórico por terceirizado", Truck],
  ] as const;

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Fiscalização de contratos continuados</p>
          <h1>Controle de materiais</h1>
          <p>Materiais previstos, terceirizados cadastrados e entregas registradas individualmente.</p>
        </div>
        <Link className="button-primary" href="/entregas">Registrar entrega</Link>
      </header>
      <section className="grid-cards">
        {metrics.map(([label, value, foot, Icon]) => (
          <article className="card" key={label}>
            <div className="metric-label"><span>{label}</span><Icon className="size-4" color="#16865d" /></div>
            <div className="metric-value">{value}</div>
            <div className="metric-foot">{foot}</div>
          </article>
        ))}
      </section>
      <section className="section-grid">
        <article className="card">
          <div className="section-title"><h2>Entregas recentes</h2><Link href="/entregas">Ver todas →</Link></div>
          {recent.length ? (
            <div className="data-table-wrap">
              <table><thead><tr><th>Terceirizado</th><th>Material</th><th>Quantidade</th><th>Data</th></tr></thead>
                <tbody>{recent.map((delivery) => <tr key={delivery.id}>
                  <td><strong>{delivery.worker.name}</strong></td><td>{delivery.product.name}</td>
                  <td>{delivery.quantity.toString()} {delivery.unitCode}</td>
                  <td>{delivery.allocatedAt.toLocaleDateString("pt-BR")}</td>
                </tr>)}</tbody>
              </table>
            </div>
          ) : <div className="empty">Nenhuma entrega individual registrada ainda.</div>}
        </article>
        <article className="card">
          <div className="section-title"><h2>Materiais por tipo</h2><Link href="/materiais">Abrir catálogo →</Link></div>
          <div className="decision-list">
            {categories.map((category) => <div className="notice success" key={category.class}>
              <strong>{classLabel(category.class)}</strong><span style={{ float: "right" }}>{category._count}</span>
            </div>)}
          </div>
        </article>
      </section>
    </>
  );
}

function classLabel(value: string) {
  return ({ CONSUMABLE: "Materiais de consumo", UTENSIL: "Utensílios", MACHINE: "Máquinas", EQUIPMENT: "Equipamentos", PPE: "EPIs", UNIFORM: "Uniformes" } as Record<string, string>)[value] ?? value;
}
