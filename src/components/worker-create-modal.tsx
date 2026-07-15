"use client";

import { useEffect, useRef, useState } from "react";
import { UserPlus, X } from "lucide-react";
import { WorkerCreateForm } from "@/components/worker-create-form";

type Option = { id: string; label: string };

export function WorkerCreateModal({ roles }: { roles: Option[] }) {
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
      <button type="button" className="button-primary" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <UserPlus className="size-4" />
        Novo terceirizado
      </button>
      {open && (
        <div className="modal-layer" onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}>
          <section className="card form-dialog" role="dialog" aria-modal="true" aria-labelledby="worker-create-title">
            <header className="dialog-header">
              <div><p className="eyebrow">Cadastro individual</p><h2 id="worker-create-title">Novo terceirizado</h2></div>
              <button ref={closeRef} type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Fechar cadastro"><X className="size-5" /></button>
            </header>
            <div className="form-dialog-body">
              <WorkerCreateForm roles={roles} />
            </div>
          </section>
        </div>
      )}
    </>
  );
}
