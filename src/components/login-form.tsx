"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { LockKeyhole, LoaderCircle } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(formData: FormData) {
    setPending(true);
    setError("");
    const result = await signIn("credentials", {
      email: String(formData.get("email")),
      password: String(formData.get("password")),
      redirect: false,
    });
    setPending(false);
    if (result?.error) return setError("E-mail ou senha inválidos.");
    router.push(params.get("callbackUrl") || "/");
    router.refresh();
  }

  return (
    <form action={submit} className="space-y-5">
      <label className="field-label">
        E-mail institucional
        <input
          className="field"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </label>
      <label className="field-label">
        Senha
        <input
          className="field"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
        />
      </label>
      {error && (
        <p className="notice">
          {error}
        </p>
      )}
      {params.get("revoked") === "1" && !error && (
        <p className="notice">Seu acesso foi encerrado ou alterado. Entre novamente com uma conta ativa.</p>
      )}
      <button className="button-primary w-full" disabled={pending}>
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" />
        ) : (
          <LockKeyhole className="size-4" />
        )}
        {pending ? "Autenticando…" : "Entrar no sistema"}
      </button>
    </form>
  );
}
