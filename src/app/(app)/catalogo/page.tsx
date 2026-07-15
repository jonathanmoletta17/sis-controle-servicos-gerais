import Image from "next/image";
import type { ProductClass } from "@prisma/client";
import { ImageOff } from "lucide-react";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ q?: string; classe?: string }> }) {
  const params = await searchParams;
  const classFilter = params.classe as ProductClass | undefined;
  const [products, total, withPhoto] = await Promise.all([
    db.product.findMany({
      where: { active: true, ...(params.q ? { name: { contains: params.q, mode: "insensitive" } } : {}), ...(classFilter ? { class: classFilter } : {}) },
      include: { category: true }, orderBy: [{ class: "asc" }, { name: "asc" }], take: 300,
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
    <div className="catalog-grid">{products.map((product) => <article className="product-card" key={product.id}>
      <div className="product-image">{product.publicImageUrl ?
        <Image src={product.publicImageUrl} alt={product.name} width={360} height={240} /> :
        <div className="product-placeholder"><ImageOff className="size-7" style={{ margin: "0 auto 8px" }} />Sem foto na planilha</div>}
      </div>
      <div className="product-body"><div><span className="badge">{classLabel(product.class)}</span></div><h3>{product.name}</h3>
        {product.specification && <p className="muted text-xs">{product.specification}</p>}
        <div className="product-meta"><span>{product.unitCode}</span><span>{product.sourceSheet} · linha {product.sourceRow}</span></div>
      </div></article>)}</div>
  </>;
}

function classLabel(value: string) { return ({ CONSUMABLE: "Consumo", UTENSIL: "Utensílio", MACHINE: "Máquina", EQUIPMENT: "Equipamento", PPE: "EPI", UNIFORM: "Uniforme" } as Record<string, string>)[value] ?? value; }
