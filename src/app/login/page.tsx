import { Suspense } from "react";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ShieldCheck } from "lucide-react";
import { authOptions } from "@/shared/auth/options";
import { LoginForm } from "@/components/login-form";
import { db } from "@/shared/infrastructure/db";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    const user = await db.user.findUnique({ where: { id: session.user.id }, select: { active: true } });
    if (user?.active) redirect("/");
  }
  return (
    <main className="login-shell">
      <div className="login-layout">
        <section className="login-brand">
          <Image src="/identidade/governo-rs-horizontal.svg" width={220} height={64} alt="Governo do Rio Grande do Sul" priority />
          <p className="eyebrow" style={{ marginTop: 34 }}>Fiscalização de contratos continuados</p>
          <h1>Controle de materiais e serviços gerais</h1>
          <p>Cadastro de terceirizados, checklists e histórico individual de cada material entregue.</p>
          <div className="trust-note"><ShieldCheck className="size-5" /><span>Acesso restrito à fiscalização da Casa Civil RS.</span></div>
        </section>
        <section className="login-panel">
          <p className="eyebrow">FISCCON</p><h2>Bem-vindo</h2>
          <p className="muted mb-8">Use suas credenciais para continuar.</p>
          <Suspense><LoginForm /></Suspense>
        </section>
      </div>
    </main>
  );
}
