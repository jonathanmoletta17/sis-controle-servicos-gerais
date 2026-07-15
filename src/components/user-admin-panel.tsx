"use client";

import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { Copy, KeyRound, LoaderCircle, UserPlus } from "lucide-react";
import {
  createUser,
  resetUserPassword,
  updateUser,
  type IdentityActionState,
} from "@/modules/identity/application/actions";

type UserItem = { id: string; name: string; email: string; role: string; active: boolean };
const initialState: IdentityActionState = { error: null, success: null };

export function UserAdminPanel({ users, currentUserId }: { users: UserItem[]; currentUserId: string }) {
  return <div className="admin-user-grid">
    <CreateUserForm />
    <section className="card"><div className="section-title"><h2>Usuários cadastrados</h2><span className="badge green">{users.filter((user) => user.active).length} ativos</span></div>
      <div className="decision-list">{users.map((user) => <UserEditor key={`${user.id}:${user.name}:${user.email}:${user.role}:${user.active}`} user={user} isSelf={user.id === currentUserId} />)}</div>
    </section>
  </div>;
}

function CreateUserForm() {
  const router = useRouter();
  const [state, action] = useActionState(createUser, initialState);
  useEffect(() => { if (state.success) router.refresh(); }, [state.success, router]);
  return <section className="card"><div className="section-title"><h2>Novo usuário</h2><UserPlus className="size-4" /></div><form action={action} className="form-grid">
    <label className="field-label">Nome<input className="field" name="name" required minLength={3} /></label>
    <label className="field-label">E-mail<input className="field" name="email" type="email" required /></label>
    <label className="field-label wide">Perfil<select className="select" name="role" defaultValue="OPERATOR"><RoleOptions /></select></label>
    <ActionFeedback state={state} />
    <div className="wide"><Submit label="Criar usuário" pendingLabel="Criando…" /></div>
  </form></section>;
}

function UserEditor({ user, isSelf }: { user: UserItem; isSelf: boolean }) {
  const router = useRouter();
  const [state, action] = useActionState(updateUser, initialState);
  const [resetState, resetAction] = useActionState(resetUserPassword, initialState);
  useEffect(() => { if (state.success) router.refresh(); }, [state.success, router]);
  return <details className="notice success user-editor"><summary><span><strong>{user.name}</strong><span className="muted text-xs"> · {user.email}</span></span><span className={`badge ${user.active ? "green" : "red"}`}>{user.active ? user.role : "INATIVO"}</span></summary>
    <form action={action} className="form-grid mt-4">
      <input type="hidden" name="id" value={user.id} />
      <label className="field-label">Nome<input className="field" name="name" defaultValue={user.name} required minLength={3} /></label>
      <label className="field-label">E-mail<input className="field" name="email" type="email" defaultValue={user.email} required /></label>
      <label className="field-label">Perfil<select className="select" name="role" defaultValue={user.role}><RoleOptions /></select></label>
      <label className="field-label">Status<select className="select" name="active" defaultValue={user.active ? "yes" : "no"} disabled={isSelf}><option value="yes">Ativo</option><option value="no">Inativo</option></select>{isSelf && <input type="hidden" name="active" value="yes" />}</label>
      <ActionFeedback state={state} />
      <div className="wide"><Submit label="Salvar usuário" pendingLabel="Salvando…" /></div>
    </form>
    <form action={resetAction} className="reset-password-form"><input type="hidden" name="id" value={user.id} /><Submit label="Gerar senha temporária" pendingLabel="Gerando…" secondary icon={<KeyRound className="size-4" />} /><ActionFeedback state={resetState} /></form>
  </details>;
}

function RoleOptions() {
  return <><option value="ADMIN">Administrador</option><option value="FISCAL">Fiscal</option><option value="OPERATOR">Operador</option><option value="READER">Somente leitura</option></>;
}

function ActionFeedback({ state }: { state: IdentityActionState }) {
  if (state.error) return <div className="notice error wide" role="alert">{state.error}</div>;
  if (!state.success) return null;
  return <div className="notice success wide" role="status"><strong>{state.success}</strong>{state.temporaryPassword && <div className="temporary-password"><span>{state.email}</span><code>{state.temporaryPassword}</code><button type="button" className="button-secondary" onClick={() => navigator.clipboard.writeText(state.temporaryPassword!)}><Copy className="size-4" />Copiar</button></div>}</div>;
}

function Submit({ label, pendingLabel, secondary = false, icon }: { label: string; pendingLabel: string; secondary?: boolean; icon?: React.ReactNode }) {
  const { pending } = useFormStatus();
  return <button className={secondary ? "button-secondary" : "button-primary"} disabled={pending}>{pending ? <LoaderCircle className="size-4 animate-spin" /> : icon}{pending ? pendingLabel : label}</button>;
}
