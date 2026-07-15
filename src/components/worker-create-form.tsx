"use client";

import { useActionState, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle, UserPlus } from "lucide-react";
import {
  createWorker,
  type WorkerFormState,
} from "@/modules/workforce/application/actions";

type Option = { id: string; label: string };
type RoleOption = Option & { contractId: string | null };

const initialState: WorkerFormState = { error: null };

export function WorkerCreateForm({ companies, contracts, roles }: {
  companies: Option[];
  contracts: Option[];
  roles: RoleOption[];
}) {
  const [state, action] = useActionState(createWorker, initialState);
  const [contractId, setContractId] = useState(contracts[0]?.id ?? "");
  const [companyId, setCompanyId] = useState(companies[0]?.id ?? "");
  const [roleProfileId, setRoleProfileId] = useState(() => roles.find((role) => !role.contractId || role.contractId === contracts[0]?.id)?.id ?? "");
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [startsAt, setStartsAt] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const availableRoles = useMemo(
    () => roles.filter((role) => !role.contractId || role.contractId === contractId),
    [contractId, roles],
  );
  const unavailable = !companies.length || !contracts.length || !availableRoles.length;

  return (
    <form action={action} className="form-grid">
      <label className="field-label">
        Nome completo
        <input className="field" name="name" required minLength={3} maxLength={180} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="field-label">
        CPF
        <input
          className="field"
          name="cpf"
          required
          inputMode="numeric"
          autoComplete="off"
          placeholder="000.000.000-00"
          minLength={11}
          maxLength={14}
          value={cpf}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "").slice(0, 11);
            setCpf(digits
              .replace(/(\d{3})(\d)/, "$1.$2")
              .replace(/(\d{3})(\d)/, "$1.$2")
              .replace(/(\d{3})(\d{1,2})$/, "$1-$2"));
          }}
        />
        <span className="field-help">O CPF é cifrado e usado apenas como chave única.</span>
      </label>
      <label className="field-label">
        Empresa
        <select className="select" name="companyId" required value={companyId} onChange={(event) => setCompanyId(event.target.value)}>
          {companies.map((company) => <option value={company.id} key={company.id}>{company.label}</option>)}
        </select>
      </label>
      <label className="field-label">
        Contrato
        <select className="select" name="contractId" required value={contractId} onChange={(event) => {
          const nextContractId = event.target.value;
          setContractId(nextContractId);
          setRoleProfileId(roles.find((role) => !role.contractId || role.contractId === nextContractId)?.id ?? "");
        }}>
          {contracts.map((contract) => <option value={contract.id} key={contract.id}>{contract.label}</option>)}
        </select>
      </label>
      <label className="field-label">
        Função
        <select className="select" name="roleProfileId" required value={roleProfileId} onChange={(event) => setRoleProfileId(event.target.value)}>
          {availableRoles.map((role) => <option value={role.id} key={role.id}>{role.label}</option>)}
        </select>
      </label>
      <label className="field-label">
        Data de admissão
        <input className="field" name="startsAt" type="date" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
      </label>
      <label className="field-label wide">
        Observações
        <textarea className="textarea" name="notes" rows={2} maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} />
      </label>
      {state.error && <div className="notice error wide" role="alert"><strong>Não foi possível cadastrar.</strong><br />{state.error}</div>}
      {unavailable && <div className="notice wide" role="alert">Cadastre ou ative empresa, contrato e função antes de criar um terceirizado.</div>}
      <div className="wide"><SubmitButton disabled={unavailable} /></div>
    </form>
  );
}

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button className="button-primary" disabled={pending || disabled}>
      {pending ? <LoaderCircle className="size-4 animate-spin" /> : <UserPlus className="size-4" />}
      {pending ? "Cadastrando…" : "Cadastrar e gerar checklist"}
    </button>
  );
}
