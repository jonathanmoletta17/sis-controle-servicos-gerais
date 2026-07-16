import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Serviços Gerais | Casa Civil RS · Contrato 004/2026",
  description:
    "Sistema institucional para controle de materiais, terceirizados, checklists e entregas de Serviços Gerais no Contrato 004/2026 do Estado do RS.",
  keywords: [
    "Serviços Gerais",
    "CAROLDO",
    "Contrato 004/2026",
    "Casa Civil",
    "Estado do RS",
    "Terceirizados",
    "EPI",
    "Materiais Consumíveis",
  ],
  icons: {
    icon: "/brasao-rs.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground flex flex-col">
        {children}
      </body>
    </html>
  );
}
