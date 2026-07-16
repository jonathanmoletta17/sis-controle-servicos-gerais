import { Prisma } from "@prisma/client";
import { requireRole } from "@/shared/auth/dal";
import { db } from "@/shared/infrastructure/db";

export const dynamic = "force-dynamic";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ actorId?: string; entityType?: string; action?: string; from?: string; to?: string }> }) {
  await requireRole(["ADMIN"]);
  const params = await searchParams;
  const createdAt: Prisma.DateTimeFilter = {};
  if (params.from) createdAt.gte = new Date(`${params.from}T00:00:00Z`);
  if (params.to) createdAt.lte = new Date(`${params.to}T23:59:59Z`);
  const where: Prisma.AuditLogWhereInput = {
    ...(params.actorId ? { actorId: params.actorId } : {}),
    ...(params.entityType ? { entityType: params.entityType } : {}),
    ...(params.action ? { action: params.action } : {}),
    ...(Object.keys(createdAt).length ? { createdAt } : {}),
  };
  const [logs, users, entityTypes, actions] = await Promise.all([
    db.auditLog.findMany({ where, include: { actor: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 200 }),
    db.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.auditLog.findMany({ distinct: ["entityType"], select: { entityType: true }, orderBy: { entityType: "asc" } }),
    db.auditLog.findMany({ distinct: ["action"], select: { action: true }, orderBy: { action: "asc" } }),
  ]);
  return <>
    <header className="page-header"><div><p className="eyebrow">Administração</p><h1>Auditoria</h1><p>Histórico imutável das operações relevantes, seus autores, motivos e alterações.</p></div><span className="badge green">{logs.length} eventos</span></header>
    <form className="toolbar card compact-card audit-filters">
      <select className="select" name="actorId" defaultValue={params.actorId ?? ""}><option value="">Todos os usuários</option>{users.map((user) => <option value={user.id} key={user.id}>{user.name}</option>)}</select>
      <select className="select" name="entityType" defaultValue={params.entityType ?? ""}><option value="">Todas as entidades</option>{entityTypes.map(({ entityType }) => <option value={entityType} key={entityType}>{entityType}</option>)}</select>
      <select className="select" name="action" defaultValue={params.action ?? ""}><option value="">Todas as ações</option>{actions.map(({ action }) => <option value={action} key={action}>{action}</option>)}</select>
      <input className="field" name="from" type="date" defaultValue={params.from} aria-label="Data inicial" />
      <input className="field" name="to" type="date" defaultValue={params.to} aria-label="Data final" />
      <button className="button-secondary">Filtrar</button>
    </form>
    <div className="decision-list">{logs.length ? logs.map((log) => <details className="card audit-entry" key={log.id}><summary><span><span className={`badge ${actionClass(log.action)}`}>{log.action}</span><strong>{log.entityType}</strong><span className="muted text-xs">{log.entityId ? ` · ${log.entityId}` : ""}</span></span><span className="muted text-xs">{log.createdAt.toLocaleString("pt-BR")} · {log.actor?.name ?? "sistema"}</span></summary><div className="audit-detail">
      {log.reason && <p><strong>Motivo:</strong> {log.reason}</p>}
      <div><h3>Antes</h3><pre>{formatJson(log.before)}</pre></div><div><h3>Depois</h3><pre>{formatJson(log.after)}</pre></div>
    </div></details>) : <div className="empty card">Nenhum evento corresponde aos filtros.</div>}</div>
  </>;
}

function formatJson(value: Prisma.JsonValue | null) {
  if (value == null) return "—";
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  return JSON.stringify(value, null, 2);
}

function actionClass(action: string) {
  if (["CREATE", "REACTIVATE", "CONFIRM_RECEIPT"].includes(action)) return "green";
  if (["DELETE", "DEACTIVATE", "REJECT"].includes(action)) return "red";
  return "amber";
}
