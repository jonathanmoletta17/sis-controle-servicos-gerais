import type { ProductClass } from "@prisma/client";
import { ProductCard } from "@/components/product-preview";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ q?: string; classe?: string }> }) {
  const params = await searchParams;
  const classFilter = params.classe as ProductClass | undefined;
  const [products, total, withPhoto] = await Promise.all([
    db.product.findMany({
      where: { active: true, ...(params.q ? { name: { contains: params.q, mode: "insensitive" } } : {}), ...(classFilter ? { class: classFilter } : {}) },
      include: {
        category: true,
        roleRequirements: { include: { roleProfile: true } },
        _count: { select: { allocations: { where: { voidedAt: null } } } },
      }, orderBy: [{ class: "asc" }, { name: "asc" }], take: 300,
    }),
    db.product.count({ where: { active: true } }),
    db.product.count({ where: { active: true, publicImageUrl: { not: null } } }),
  ]);
  return <>
    <header className="page-header"><div><p className="eyebrow">Catálogo da planilha</p><h1>Materiais</h1>
      <p>{total} materiais importados. {withPhoto} possuem foto na própria planilha; os demais são identificados sem imagem inventada.</p></div>
      <span className="badge green">{products.length} exibidos</span></header>
    <form className="toolbar">
      <input className="field" name="q" defaultValue={params.q} placeholder="Buscar material…" />
      <select className="select max-w-md" name="classe" defaultValue={params.classe ?? ""}>
        <option value="">Todos os tipos</option>
        <option value="CONSUMABLE">Materiais de consumo</option><option value="UTENSIL">Utensílios</option>
        <option value="MACHINE">Máquinas</option><option value="EQUIPMENT">Equipamentos</option>
        <option value="PPE">EPIs</option><option value="UNIFORM">Uniformes</option>
      </select><button className="button-secondary">Filtrar</button>
    </form>
    <p className="interaction-hint">Clique em qualquer material para ampliar a foto e consultar seus detalhes.</p>
    <div className="catalog-grid">{products.map((product) => <ProductCard key={product.id} product={{
      id: product.id, name: product.name, classLabel: classLabel(product.class), unitCode: product.unitCode,
      specification: product.specification, packaging: product.packaging, publicImageUrl: product.publicImageUrl,
      sourceSheet: product.sourceSheet, sourceRow: product.sourceRow, categoryName: product.category?.name && !product.category.name.match(/^[A-Z_]+$/) ? product.category.name : classLabel(product.class),
      roles: [...new Set(product.roleRequirements.map((requirement) => requirement.roleProfile.name))],
      deliveries: product._count.allocations,
    }} />)}</div>
  </>;
}

function classLabel(value: string) { return ({ CONSUMABLE: "Consumo", UTENSIL: "Utensílio", MACHINE: "Máquina", EQUIPMENT: "Equipamento", PPE: "EPI", UNIFORM: "Uniforme" } as Record<string, string>)[value] ?? value; }
