import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, type AppRole } from "@/hooks/use-auth";
import logoAsset from "@/assets/worship-flow-logo.png.asset.json";

export function AppShell({
  children,
  displayName,
  role,
  isAdmin,
  isCommittee = false,
}: {
  children: ReactNode;
  displayName: string;
  role: AppRole | null;
  isAdmin: boolean;
  isCommittee?: boolean;
}) {
  const navigate = useNavigate();

  async function signOut() {
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="print:hidden flex flex-wrap items-center justify-between gap-4 border-b border-border px-6 py-4">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="inline-block">
            <img src={logoAsset.url} alt="Worship Flow GKY KGD" className="h-9 w-auto" />
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="label-micro text-muted-foreground hover:text-foreground"
              activeProps={{ className: "label-micro text-foreground underline underline-offset-4" }}
            >
              Admin
            </Link>
          )}
          {(isAdmin || isCommittee) && (
            <Link
              to="/committee"
              className="label-micro text-muted-foreground hover:text-foreground"
              activeProps={{ className: "label-micro text-foreground underline underline-offset-4" }}
            >
              Committee
            </Link>
          )}
          <Link
            to="/songs"
            className="label-micro text-muted-foreground hover:text-foreground"
            activeProps={{ className: "label-micro text-foreground underline underline-offset-4" }}
          >
            Songs
          </Link>
        </div>


        <div className="flex items-center gap-4">
          <span className="label-micro text-muted-foreground">
            {displayName || "Member"}
            {role ? ` · ${ROLE_LABEL[role]}` : ""}
          </span>
          <button
            onClick={signOut}
            className="label-micro border border-border px-3 py-2 hover:bg-accent"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-12 print:max-w-none print:px-0 print:py-0">{children}</main>
    </div>
  );
}
