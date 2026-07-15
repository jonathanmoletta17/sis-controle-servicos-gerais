import Link from "next/link";
import { SearchX } from "lucide-react";

export default function NotFound() {
  return (
    <main className="state-page">
      <section className="card state-card">
        <SearchX className="state-icon" aria-hidden="true" />
        <p className="eyebrow">Registro não encontrado</p>
        <h1>Esta página não está disponível</h1>
        <p>O endereço pode estar incorreto ou o registro pode não existir mais.</p>
        <Link className="button-primary" href="/">Voltar ao dashboard</Link>
      </section>
    </main>
  );
}
