"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  async function logout() {
    await signOut({ redirect: false });
    window.location.assign("/login");
  }

  return (
    <button
      className="nav-action"
      onClick={logout}
    >
      <LogOut className="size-4" />
      Sair
    </button>
  );
}
