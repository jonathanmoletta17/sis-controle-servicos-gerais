"use server";

import { randomBytes } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { Prisma, UserRole } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole, requireSession } from "@/shared/auth/dal";
import { db } from "@/shared/infrastructure/db";

export type IdentityActionState = {
  error: string | null;
  success: string | null;
  temporaryPassword?: string;
  email?: string;
};

const emptyState: IdentityActionState = { error: null, success: null };

export async function createUser(
  _previousState: IdentityActionState,
  formData: FormData,
): Promise<IdentityActionState> {
  const session = await requireRole(["ADMIN"]);
  try {
    const input = z.object({
      name: z.string().trim().min(3).max(120),
      email: z.string().trim().email().transform((value) => value.toLowerCase()),
      role: z.nativeEnum(UserRole),
    }).parse({ name: formData.get("name"), email: formData.get("email"), role: formData.get("role") });
    const temporaryPassword = generateTemporaryPassword();
    const user = await db.user.create({ data: {
      name: input.name,
      email: input.email,
      role: input.role,
      passwordHash: await hash(temporaryPassword, 12),
    }});
    await db.auditLog.create({ data: {
      actorId: session.user.id,
      action: "CREATE",
      entityType: "User",
      entityId: user.id,
      after: { name: user.name, email: user.email, role: user.role, active: user.active },
    }});
    revalidatePath("/administracao/usuarios");
    return { success: "Usuário criado. Copie a senha temporária agora.", error: null, temporaryPassword, email: user.email };
  } catch (error) {
    return identityError(error);
  }
}

export async function updateUser(
  _previousState: IdentityActionState,
  formData: FormData,
): Promise<IdentityActionState> {
  const session = await requireRole(["ADMIN"]);
  try {
    const input = z.object({
      id: z.string().cuid(),
      name: z.string().trim().min(3).max(120),
      email: z.string().trim().email().transform((value) => value.toLowerCase()),
      role: z.nativeEnum(UserRole),
      active: z.enum(["yes", "no"]),
    }).parse({ id: formData.get("id"), name: formData.get("name"), email: formData.get("email"), role: formData.get("role"), active: formData.get("active") });
    if (input.id === session.user.id && (input.active === "no" || input.role !== "ADMIN")) {
      throw new Error("Você não pode remover o próprio acesso administrativo.");
    }
    const before = await db.user.findUniqueOrThrow({ where: { id: input.id } });
    const user = await db.user.update({ where: { id: input.id }, data: {
      name: input.name,
      email: input.email,
      role: input.role,
      active: input.active === "yes",
    }});
    await db.auditLog.create({ data: {
      actorId: session.user.id,
      action: "UPDATE",
      entityType: "User",
      entityId: user.id,
      before: { name: before.name, email: before.email, role: before.role, active: before.active },
      after: { name: user.name, email: user.email, role: user.role, active: user.active },
    }});
    revalidatePath("/administracao/usuarios");
    return { ...emptyState, success: "Usuário atualizado." };
  } catch (error) {
    return identityError(error);
  }
}

export async function resetUserPassword(
  _previousState: IdentityActionState,
  formData: FormData,
): Promise<IdentityActionState> {
  const session = await requireRole(["ADMIN"]);
  try {
    const id = z.string().cuid().parse(formData.get("id"));
    const temporaryPassword = generateTemporaryPassword();
    const user = await db.user.update({ where: { id }, data: { passwordHash: await hash(temporaryPassword, 12) } });
    await db.auditLog.create({ data: {
      actorId: session.user.id,
      action: "RESET_PASSWORD",
      entityType: "User",
      entityId: user.id,
      after: { email: user.email },
    }});
    return { error: null, success: "Senha redefinida. Copie a senha temporária agora.", temporaryPassword, email: user.email };
  } catch (error) {
    return identityError(error);
  }
}

export async function changeOwnPassword(
  _previousState: IdentityActionState,
  formData: FormData,
): Promise<IdentityActionState> {
  const session = await requireSession();
  try {
    const input = z.object({
      currentPassword: z.string().min(8).max(128),
      newPassword: z.string().min(12).max(128),
      confirmation: z.string().min(12).max(128),
    }).refine((value) => value.newPassword === value.confirmation, { message: "A confirmação não corresponde à nova senha." }).parse({
      currentPassword: formData.get("currentPassword"),
      newPassword: formData.get("newPassword"),
      confirmation: formData.get("confirmation"),
    });
    const user = await db.user.findUniqueOrThrow({ where: { id: session.user.id } });
    if (!(await compare(input.currentPassword, user.passwordHash))) throw new Error("Senha atual incorreta.");
    if (await compare(input.newPassword, user.passwordHash)) throw new Error("A nova senha deve ser diferente da atual.");
    await db.$transaction([
      db.user.update({ where: { id: user.id }, data: { passwordHash: await hash(input.newPassword, 12) } }),
      db.auditLog.create({ data: { actorId: user.id, action: "CHANGE_PASSWORD", entityType: "User", entityId: user.id } }),
    ]);
    return { ...emptyState, success: "Senha alterada com sucesso." };
  } catch (error) {
    return identityError(error);
  }
}

function generateTemporaryPassword() {
  return `Rs!${randomBytes(18).toString("base64url")}9a`;
}

function identityError(error: unknown): IdentityActionState {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return { ...emptyState, error: "Já existe um usuário com este e-mail." };
  if (error instanceof z.ZodError) return { ...emptyState, error: error.issues[0]?.message ?? "Revise os campos informados." };
  return { ...emptyState, error: error instanceof Error ? error.message : "Não foi possível concluir a operação." };
}
