import { AppShell } from "@/components/app-shell";
import { requireSession } from "@/shared/auth/dal";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  return <AppShell session={session}>{children}</AppShell>;
}
