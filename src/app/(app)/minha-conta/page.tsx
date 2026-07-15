import { AccountPasswordForm } from "@/components/account-password-form";
import { requireSession } from "@/shared/auth/dal";

export default async function AccountPage() {
  const session = await requireSession();
  return <>
    <header className="page-header"><div><p className="eyebrow">Segurança da conta</p><h1>Minha conta</h1><p>Atualize sua senha de acesso sem expor credenciais para outros usuários.</p></div><span className="badge green">{session.user.role}</span></header>
    <section className="card account-card"><div className="section-title"><h2>{session.user.name}</h2></div><p className="muted text-xs">{session.user.email}</p><div className="mt-4"><AccountPasswordForm /></div></section>
  </>;
}
