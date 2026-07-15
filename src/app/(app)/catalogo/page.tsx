import type { ProductClass } from "@prisma/client";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; classe?: string }>;
}) {
  const params = await searchParams;
  const classFilter = params.classe as ProductClass | undefined;
  const products = await db.product.findMany({
    where: {
      active: true,
      ...(params.q
        ? { name: { contains: params.q, mode: "insensitive" } }
        : {}),
      ...(classFilter ? { class: classFilter } : {}),
    },
    include: { category: true, _count: { select: { obligations: true } } },
    orderBy: [{ class: "asc" }, { name: "asc" }],
    take: 300,
  });
  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Base normalizada</p>
          <h1>Catálogo</h1>
          <p>
            Materiais, equipamentos, uniformes e EPI com rastreabilidade até a
            aba e linha de origem.
          </p>
        </div>
        <span className="badge green">{products.length} itens</span>
      </header>
      <form className="toolbar">
        <input
          className="field"
          name="q"
          defaultValue={params.q}
          placeholder="Buscar descrição…"
        />
        <select
          className="select max-w-md"
          name="classe"
          defaultValue={params.classe ?? ""}
        >
          <option value="">Todas as classes</option>
          {[
            "CONSUMABLE",
            "UTENSIL",
            "MACHINE",
            "EQUIPMENT",
            "PPE",
            "UNIFORM",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <button className="button-secondary">Filtrar</button>
      </form>
      <div className="data-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Classe</th>
              <th>Unidade</th>
              <th>Origem</th>
              <th>Regras</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <strong>{product.name}</strong>
                  {product.specification && (
                    <div className="muted text-xs max-w-md">
                      {product.specification}
                    </div>
                  )}
                </td>
                <td>
                  <span className="badge">{product.class}</span>
                </td>
                <td>{product.unitCode}</td>
                <td>
                  {product.sourceSheet}
                  <div className="muted text-xs">linha {product.sourceRow}</div>
                </td>
                <td>{product._count.obligations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
