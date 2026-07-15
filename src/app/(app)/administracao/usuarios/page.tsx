import { UserAdminPanel } from "@/components/user-admin-panel";
import { requireRole } from "@/shared/auth/dal";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage() {
  const session = await requireRole(["ADMIN"]);
  const users = await db.user.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] });
  return <>
    <header className="page-header"><div><p className="eyebrow">Administração</p><h1>Usuários</h1><p>Controle quem acessa o sistema e o nível de autorização de cada pessoa.</p></div><span className="badge green">{users.length} cadastrados</span></header>
    <UserAdminPanel users={users.map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, active: user.active }))} currentUserId={session.user.id} />
  </>;
}
