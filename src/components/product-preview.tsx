"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImageOff, PackageOpen, X } from "lucide-react";

export type ProductPreviewData = {
  id: string;
  name: string;
  classLabel: string;
  unitCode: string;
  specification?: string | null;
  packaging?: string | null;
  publicImageUrl?: string | null;
  sourceSheet?: string | null;
  sourceRow?: number | null;
  categoryName?: string | null;
  roles?: string[];
  deliveries?: number;
};

export function ProductPreviewButton({ product, children, className = "material-link" }: {
  product: ProductPreviewData;
  children: ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [open]);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-haspopup="dialog">{children}</button>
      {open && (
        <div className="modal-layer" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
          <section className="product-dialog" role="dialog" aria-modal="true" aria-labelledby={`product-${product.id}`}>
            <header className="dialog-header">
              <div><p className="eyebrow">Detalhes do material</p><h2 id={`product-${product.id}`}>{product.name}</h2></div>
              <button ref={closeRef} type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Fechar visualização"><X className="size-5" /></button>
            </header>
            <div className="product-dialog-grid">
              <div className="product-dialog-image">
                {product.publicImageUrl ? <Image src={product.publicImageUrl} alt={product.name} width={720} height={560} priority /> : <div className="product-placeholder"><ImageOff className="size-10" />Sem foto vinculada na planilha</div>}
              </div>
              <div className="product-dialog-content">
                <div className="actions"><span className="badge green">{product.classLabel}</span><span className="badge">Unidade: {product.unitCode}</span></div>
                {product.specification && <div><h3>Especificação</h3><p>{product.specification}</p></div>}
                {product.packaging && <div><h3>Embalagem</h3><p>{product.packaging}</p></div>}
                <div className="detail-grid">
                  <div><span>Categoria</span><strong>{product.categoryName ?? product.classLabel}</strong></div>
                  <div><span>Entregas registradas</span><strong>{product.deliveries ?? 0}</strong></div>
                </div>
                {!!product.roles?.length && <div><h3>Funções vinculadas ({product.roles.length})</h3><div className="tag-list">{product.roles.map((role) => <span className="badge" key={role}>{role}</span>)}</div></div>}
                <div className="source-note"><PackageOpen className="size-4" /><span>Fonte: {product.sourceSheet ?? "cadastro do sistema"}{product.sourceRow ? ` · linha ${product.sourceRow}` : ""}</span></div>
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export function ProductCard({ product }: { product: ProductPreviewData }) {
  return (
    <ProductPreviewButton product={product} className="product-card product-card-button">
      <span className="product-image">
        {product.publicImageUrl ? <Image src={product.publicImageUrl} alt={product.name} width={360} height={240} /> : <span className="product-placeholder"><ImageOff className="size-7" />Sem foto na planilha</span>}
      </span>
      <span className="product-body"><span><span className="badge">{product.classLabel}</span></span><strong className="product-title">{product.name}</strong>
        {product.specification && <span className="muted text-xs product-description">{product.specification}</span>}
        <span className="product-meta"><span>{product.unitCode}</span><span>{product.sourceSheet} · linha {product.sourceRow}</span></span>
      </span>
    </ProductPreviewButton>
  );
}
