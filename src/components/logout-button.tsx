"use client";

import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  async function logout() {
    await signOut({ redirect: false });
    window.location.assign("/login");
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
      title="Sair"
      onClick={logout}
    >
      <LogOut className="size-4" />
    </Button>
  );
}
