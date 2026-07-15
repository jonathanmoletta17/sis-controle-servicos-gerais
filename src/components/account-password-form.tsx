"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { KeyRound, LoaderCircle } from "lucide-react";
import { changeOwnPassword, type IdentityActionState } from "@/modules/identity/application/actions";

const initialState: IdentityActionState = { error: null, success: null };

export function AccountPasswordForm() {
  const [state, action] = useActionState(changeOwnPassword, initialState);
  return <form action={action} className="form-grid">
    <label className="field-label wide">Senha atual<input className="field" name="currentPassword" type="password" required minLength={8} autoComplete="current-password" /></label>
    <label className="field-label">Nova senha<input className="field" name="newPassword" type="password" required minLength={12} autoComplete="new-password" /></label>
    <label className="field-label">Confirmar nova senha<input className="field" name="confirmation" type="password" required minLength={12} autoComplete="new-password" /></label>
    <p className="field-help wide">Use ao menos 12 caracteres. A troca passa a valer no próximo login.</p>
    {state.error && <div className="notice error wide" role="alert">{state.error}</div>}
    {state.success && <div className="notice success wide" role="status">{state.success}</div>}
    <div className="wide"><PasswordButton /></div>
  </form>;
}

function PasswordButton() {
  const { pending } = useFormStatus();
  return <button className="button-primary" disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : <KeyRound className="size-4" />}{pending ? "Alterando…" : "Alterar senha"}</button>;
}
