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
  const [pwOpen, setPwOpen] = useState(false);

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
            onClick={() => setPwOpen(true)}
            className="label-micro border border-border px-3 py-2 hover:bg-accent"
          >
            Change password
          </button>
          <button
            onClick={signOut}
            className="label-micro border border-border px-3 py-2 hover:bg-accent"
          >
            Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-12 print:max-w-none print:px-0 print:py-0">{children}</main>
      {pwOpen && <ChangePasswordDialog onClose={() => setPwOpen(false)} />}
    </div>
  );
}

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (next.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (next !== confirm) {
      setError("New passwords do not match.");
      return;
    }
    setPending(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.email) throw new Error("Could not verify your account.");
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: current,
      });
      if (signInError) throw new Error("Current password is incorrect.");
      const { error: updateError } = await supabase.auth.updateUser({ password: next });
      if (updateError) throw new Error(updateError.message);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change the password.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/30 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Change password"
    >
      <div className="w-full max-w-sm border border-border bg-background">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="label-micro">Change password</h2>
          <button onClick={onClose} className="label-micro text-muted-foreground hover:text-foreground">
            Close
          </button>
        </div>
        {done ? (
          <div className="space-y-4 px-6 py-5">
            <p className="text-sm">Your password has been changed.</p>
            <button
              onClick={onClose}
              className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80"
            >
              Done
            </button>
          </div>
        ) : (
          <form className="space-y-4 px-6 py-5" onSubmit={submit}>
            <label className="space-y-2 block">
              <span className="label-micro block">Current password</span>
              <input
                type="password"
                className={inputClass}
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                autoComplete="current-password"
              />
            </label>
            <label className="space-y-2 block">
              <span className="label-micro block">New password</span>
              <input
                type="password"
                className={inputClass}
                value={next}
                onChange={(e) => setNext(e.target.value)}
                autoComplete="new-password"
              />
            </label>
            <label className="space-y-2 block">
              <span className="label-micro block">Confirm new password</span>
              <input
                type="password"
                className={inputClass}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
              />
            </label>
            {error && (
              <p className="border border-foreground px-3 py-2 text-xs" role="alert">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={pending || !current || !next || !confirm}
              className="label-micro bg-foreground px-5 py-3 text-background hover:opacity-80 disabled:opacity-40"
            >
              {pending ? "Saving…" : "Change password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
