"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle, Pencil, RotateCcw, UserX } from "lucide-react";
import {
  deactivateWorker,
  reactivateWorker,
  updateWorker,
  type WorkerMutationState,
} from "@/modules/workforce/application/actions";

const initialState: WorkerMutationState = { error: null };

export function WorkerManagementPanel({ worker, companies, roles }: {
  worker: {
    id: string;
    name: string;
    active: boolean;
    companyId: string | null;
    roleProfileId: string | null;
    startsAt: string | null;
    notes: string | null;
  };
  companies: Array<{ id: string; label: string }>;
  roles: Array<{ id: string; label: string }>;
}) {
  return (
    <div className="management-grid">
      <EditWorkerForm worker={worker} companies={companies} roles={roles} />
      {worker.active ? <DeactivateForm workerId={worker.id} /> : <ReactivateForm workerId={worker.id} />}
    </div>
  );
}

function EditWorkerForm({ worker, companies, roles }: Parameters<typeof WorkerManagementPanel>[0]) {
  const [state, action] = useActionState(updateWorker, initialState);
  return (
    <details className="card management-card">
      <summary><span><Pencil className="size-4" />Editar cadastro</span><span className="muted text-xs">Nome, função, empresa e admissão</span></summary>
      <form action={action} className="form-grid mt-4">
        <input type="hidden" name="id" value={worker.id} />
        <label className="field-label">Nome completo<input className="field" name="name" required minLength={3} defaultValue={worker.name} /></label>
        <label className="field-label">Empresa<select className="select" name="companyId" required defaultValue={worker.companyId ?? undefined}>{companies.map((company) => <option key={company.id} value={company.id}>{company.label}</option>)}</select></label>
        <label className="field-label">Função<select className="select" name="roleProfileId" required defaultValue={worker.roleProfileId ?? undefined}>{roles.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}</select></label>
        <label className="field-label">Data de admissão<input className="field" name="startsAt" type="date" required defaultValue={worker.startsAt?.slice(0, 10)} /></label>
        <label className="field-label wide">Observações<textarea className="textarea" name="notes" rows={2} maxLength={1000} defaultValue={worker.notes ?? ""} /></label>
        <label className="field-label wide">Motivo da alteração<input className="field" name="reason" required minLength={3} maxLength={500} placeholder="Ex.: correção cadastral ou mudança de função" /></label>
        {state.error && <div className="notice error wide" role="alert">{state.error}</div>}
        <div className="wide"><PendingButton label="Salvar alterações" pendingLabel="Salvando…" icon={<Pencil className="size-4" />} /></div>
      </form>
    </details>
  );
}

function DeactivateForm({ workerId }: { workerId: string }) {
  const [state, action] = useActionState(deactivateWorker, initialState);
  return (
    <details className="card management-card danger-zone">
      <summary><span><UserX className="size-4" />Desligar terceirizado</span><span className="muted text-xs">O histórico será preservado</span></summary>
      <form action={action} className="form-grid mt-4">
        <input type="hidden" name="id" value={workerId} />
        <label className="field-label">Data do desligamento<input className="field" name="endsAt" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /></label>
        <label className="field-label">Motivo<input className="field" name="reason" required minLength={3} maxLength={500} /></label>
        {state.error && <div className="notice error wide" role="alert">{state.error}</div>}
        <div className="wide"><PendingButton label="Confirmar desligamento" pendingLabel="Desligando…" icon={<UserX className="size-4" />} danger /></div>
      </form>
    </details>
  );
}

function ReactivateForm({ workerId }: { workerId: string }) {
  const [state, action] = useActionState(reactivateWorker, initialState);
  return (
    <details className="card management-card">
      <summary><span><RotateCcw className="size-4" />Reativar terceirizado</span><span className="muted text-xs">Preserva os ciclos anteriores</span></summary>
      <form action={action} className="form-grid mt-4">
        <input type="hidden" name="id" value={workerId} />
        <label className="field-label wide">Motivo da reativação<input className="field" name="reason" required minLength={3} maxLength={500} /></label>
        {state.error && <div className="notice error wide" role="alert">{state.error}</div>}
        <div className="wide"><PendingButton label="Reativar" pendingLabel="Reativando…" icon={<RotateCcw className="size-4" />} /></div>
      </form>
    </details>
  );
}

function PendingButton({ label, pendingLabel, icon, danger = false }: { label: string; pendingLabel: string; icon: React.ReactNode; danger?: boolean }) {
  const { pending } = useFormStatus();
  return <button className={danger ? "button-secondary button-danger" : "button-primary"} disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : icon}{pending ? pendingLabel : label}</button>;
}
