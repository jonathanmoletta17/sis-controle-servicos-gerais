"use client";

import { Printer } from "lucide-react";

export function PrintReportButton() {
  return <button className="button-primary" type="button" onClick={() => window.print()}><Printer className="size-4" />Imprimir / salvar PDF</button>;
}
