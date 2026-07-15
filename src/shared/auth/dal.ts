import "server-only";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import type { UserRole } from "@prisma/client";
import { authOptions } from "@/shared/auth/options";
import { db } from "@/shared/infrastructure/db";

export async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  const currentUser = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  if (!currentUser?.active) redirect("/login?revoked=1");
  session.user.id = currentUser.id;
  session.user.name = currentUser.name;
  session.user.email = currentUser.email;
  session.user.role = currentUser.role;
  return session;
}

export async function requireRole(roles: UserRole[]) {
  const session = await requireSession();
  if (!roles.includes(session.user.role)) redirect("/?forbidden=1");
  return session;
}
