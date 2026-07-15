import { db } from "@/shared/infrastructure/db";
import { signedQuantity } from "@/modules/stock/domain/balance";

export const dynamic = "force-dynamic";
export default async function StockPage() {
  const movements = await db.stockMovement.findMany({
    include: { product: true, location: true, createdBy: true },
    orderBy: { occurredAt: "desc" },
    take: 1000,
  });
  const balances = new Map<
    string,
    { name: string; location: string; unit: string; quantity: number }
  >();
  for (const m of movements) {
    const key = `${m.productId}:${m.variantId ?? ""}:${m.locationId}`;
    const row = balances.get(key) ?? {
      name: m.product.name,
      location: m.location.name,
      unit: m.unitCode,
      quantity: 0,
    };
    row.quantity += signedQuantity(m.type, Number(m.quantity));
    balances.set(key, row);
  }
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Razão de movimentações</p>
          <h1>Estoque</h1>
          <p>
            O saldo é consequência de movimentos auditáveis; não substitui
            obrigação contratual sem decisão explícita.
          </p>
        </div>
        <span className="badge green">{balances.size} saldos</span>
      </header>
      <section className="section-grid">
        <article>
          <div className="data-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Local</th>
                  <th>Saldo</th>
                </tr>
              </thead>
              <tbody>
                {[...balances.values()].length ? (
                  [...balances.values()]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((r, i) => (
                      <tr key={`${r.name}-${i}`}>
                        <td>{r.name}</td>
                        <td>{r.location}</td>
                        <td>
                          <strong>
                            {r.quantity.toLocaleString("pt-BR")} {r.unit}
                          </strong>
                        </td>
                      </tr>
                    ))
                ) : (
                  <tr>
                    <td colSpan={3} className="empty">
                      O estoque será constituído após o primeiro aceite.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
        <article className="card">
          <div className="section-title">
            <h2>Movimentos recentes</h2>
          </div>
          {movements.slice(0, 10).map((m) => (
            <div className="notice success mb-4" key={m.id}>
              <strong>{m.type}</strong> · {m.quantity.toString()} {m.unitCode}
              <br />
              <span className="muted text-xs">
                {m.product.name} · {m.occurredAt.toLocaleString("pt-BR")}
              </span>
            </div>
          ))}
        </article>
      </section>
    </>
  );
}
