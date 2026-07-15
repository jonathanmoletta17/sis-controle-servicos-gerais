"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import { ImageOff, LoaderCircle, UserPlus } from "lucide-react";
import {
  createWorker,
  type WorkerFormState,
} from "@/modules/workforce/application/actions";

type Option = { id: string; label: string };

const initialState: WorkerFormState = { error: null };

export function WorkerCreateForm({ roles }: { roles: Option[] }) {
  const [state, action] = useActionState(createWorker, initialState);
  const [roleProfileId, setRoleProfileId] = useState(roles[0]?.id ?? "");
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [startsAt, setStartsAt] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const unavailable = !roles.length;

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
        Função
        <select className="select" name="roleProfileId" required value={roleProfileId} onChange={(event) => setRoleProfileId(event.target.value)}>
          {roles.map((role) => <option value={role.id} key={role.id}>{role.label}</option>)}
        </select>
      </label>
      <label className="field-label">
        Data de admissão
        <input className="field" name="startsAt" type="date" required value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
      </label>
      <label className="field-label wide">
        Foto do terceirizado
        <div className="photo-field">
          <span className="photo-preview">
            {photoPreview ? <Image src={photoPreview} alt="Pré-visualização" width={56} height={56} unoptimized /> : <ImageOff className="size-6" />}
          </span>
          <input
            className="field"
            name="photo"
            type="file"
            accept="image/jpeg,image/png"
            onChange={(event) => {
              const file = event.target.files?.[0];
              setPhotoPreview(file ? URL.createObjectURL(file) : null);
            }}
          />
        </div>
        <span className="field-help">Opcional. JPG ou PNG.</span>
      </label>
      <label className="field-label wide">
        Observações
        <textarea className="textarea" name="notes" rows={2} maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} />
      </label>
      {state.error && <div className="notice error wide" role="alert"><strong>Não foi possível cadastrar.</strong><br />{state.error}</div>}
      {unavailable && <div className="notice wide" role="alert">Cadastre ou ative uma função antes de criar um terceirizado.</div>}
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
