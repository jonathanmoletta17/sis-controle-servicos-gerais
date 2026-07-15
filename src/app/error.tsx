"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="state-page">
      <section className="card state-card" role="alert">
        <AlertTriangle className="state-icon" aria-hidden="true" />
        <p className="eyebrow">Não foi possível concluir</p>
        <h1>Ocorreu um erro inesperado</h1>
        <p>Revise os dados informados e tente novamente. Se o problema continuar, comunique a fiscalização.</p>
        <button className="button-primary" onClick={reset}><RotateCcw className="size-4" />Tentar novamente</button>
      </section>
    </main>
  );
}
