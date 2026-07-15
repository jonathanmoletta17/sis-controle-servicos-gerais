import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { Building2, ShieldCheck } from "lucide-react";
import { authOptions } from "@/shared/auth/options";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/");
  return (
    <main className="login-shell">
      <section className="login-brand">
        <div className="brand-mark">
          <Building2 className="size-7" />
        </div>
        <p className="eyebrow">Governo do Estado do Rio Grande do Sul</p>
        <h1>Controle de Serviços Gerais</h1>
        <p>
          Fiscalização contratual, recebimentos, conformidade e rastreabilidade
          em um único ambiente operacional.
        </p>
        <div className="trust-note">
          <ShieldCheck className="size-5" />
          <span>
            Dados da planilha preservados com origem, linha e alertas de
            interpretação.
          </span>
        </div>
      </section>
      <section className="login-panel glass-card">
        <p className="eyebrow">Acesso restrito</p>
        <h2>Bem-vindo</h2>
        <p className="muted mb-8">Use suas credenciais para continuar.</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
