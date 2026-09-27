import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { listLoginMembers, setInitialPassword } from "@/lib/member-auth.functions";
import { syntheticEmail, type LoginMember } from "@/lib/member-login";
import logoAsset from "@/assets/worship-flow-logo.png.asset.json";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — Worship Flow" },
      {
        name: "description",
        content: "Sign in or create an account to plan and read worship services.",
      },
      { property: "og:title", content: "Sign in — Worship Flow" },
      { property: "og:description", content: "Access your worship planning dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const inputClass =
  "w-full border border-input bg-background px-3 py-2 text-sm outline-none focus:border-foreground";

type Path = "choose" | "member" | "staff";

function AuthPage() {
  const navigate = useNavigate();
  const [path, setPath] = useState<Path>("choose");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // staff
  const [email, setEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");

  // member
  const [members, setMembers] = useState<LoginMember[]>([]);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<LoginMember | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  useEffect(() => {
    if (path !== "member" || members.length) return;
    void listLoginMembers()
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [path, members.length]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members.slice(0, 8);
    return members.filter((m) => m.display_name.toLowerCase().includes(q)).slice(0, 8);
  }, [query, members]);

  async function staffSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await supabase.auth.signInWithPassword({
        email,
        password: staffPassword,
      });
      if (err) throw err;
      await navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function memberSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!picked) return;
    setBusy(true);
    setError(null);
    try {
      if (picked.must_set_password) {
        if (password !== confirm) throw new Error("The two passwords do not match.");
        await setInitialPassword({ data: { loginName: picked.login_name, password } });
      }
      const { error: err } = await supabase.auth.signInWithPassword({
        email: syntheticEmail(picked.login_name),
        password,
      });
      if (err) throw new Error("That password is not right. Try again.");
      await navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border px-6 py-5">
        <Link to="/" className="inline-block">
          <img src={logoAsset.url} alt="Worship Flow GKY KGD" className="h-9 w-auto" />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm border border-border p-8">
          {path === "choose" && (
            <>
              <p className="label-micro text-muted-foreground">Sign in</p>
              <h1 className="mt-3 text-2xl font-medium tracking-tight">Who are you?</h1>
              <div className="mt-8 grid gap-3">
                <button
                  onClick={() => {
                    setPath("member");
                    setError(null);
                  }}
                  className="label-micro border border-border px-4 py-4 hover:bg-accent"
                >
                  Team member
                </button>
                <button
                  onClick={() => {
                    setPath("staff");
                    setError(null);
                  }}
                  className="label-micro border border-border px-4 py-4 hover:bg-accent"
                >
                  Admin / Committee
                </button>
              </div>
              <p className="mt-6 text-xs text-muted-foreground">
                Team members sign in with the name their admin registered — no email needed.
              </p>
            </>
          )}

          {path === "staff" && (
            <>
              <p className="label-micro text-muted-foreground">Admin / Committee</p>
              <h1 className="mt-3 text-2xl font-medium tracking-tight">Welcome back</h1>
              <form onSubmit={staffSubmit} className="mt-8 space-y-5">
                <div className="space-y-2">
                  <label className="label-micro block" htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    className={inputClass}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="label-micro block" htmlFor="staffpass">
                    Password
                  </label>
                  <input
                    id="staffpass"
                    type="password"
                    required
                    minLength={6}
                    className={inputClass}
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                  />
                </div>
                {error && (
                  <p className="border border-foreground px-3 py-2 text-xs" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="label-micro w-full bg-foreground px-4 py-3 text-background hover:opacity-80 disabled:opacity-40"
                >
                  {busy ? "Please wait" : "Sign in"}
                </button>
              </form>
            </>
          )}

          {path === "member" && (
            <>
              <p className="label-micro text-muted-foreground">Team member</p>
              <h1 className="mt-3 text-2xl font-medium tracking-tight">Find your name</h1>
              <form onSubmit={memberSubmit} className="mt-8 space-y-5">
                <div className="space-y-2">
                  <label className="label-micro block" htmlFor="member-name">
                    Your name
                  </label>
                  <input
                    id="member-name"
                    className={inputClass}
                    autoComplete="off"
                    placeholder="Start typing…"
                    value={picked ? picked.display_name : query}
                    onChange={(e) => {
                      setPicked(null);
                      setQuery(e.target.value);
                      setError(null);
                    }}
                  />
                  {!picked && (
                    <ul className="max-h-48 overflow-auto border border-border">
                      {matches.length === 0 && (
                        <li className="px-3 py-2 text-xs text-muted-foreground">
                          No member matches that name.
                        </li>
                      )}
                      {matches.map((m) => (
                        <li key={m.id} className="border-b border-border last:border-b-0">
                          <button
                            type="button"
                            className="w-full px-3 py-2 text-left text-sm hover:bg-accent"
                            onClick={() => {
                              if (m.needs_email_login) {
                                setPath("staff");
                                setError(
                                  `${m.display_name} has admin or committee access — sign in with email.`,
                                );
                                return;
                              }
                              setPicked(m);
                              setPassword("");
                              setConfirm("");
                            }}
                          >
                            {m.display_name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {picked && (
                  <>
                    <div className="space-y-2">
                      <label className="label-micro block" htmlFor="member-pass">
                        {picked.must_set_password ? "New password" : "Password"}
                      </label>
                      <input
                        id="member-pass"
                        type="password"
                        required
                        minLength={6}
                        className={inputClass}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                    {picked.must_set_password && (
                      <div className="space-y-2">
                        <label className="label-micro block" htmlFor="member-confirm">
                          {picked.must_set_password ? "Confirm new password" : "Confirm password"}
                        </label>
                        <input
                          id="member-confirm"
                          type="password"
                          required
                          minLength={6}
                          className={inputClass}
                          value={confirm}
                          onChange={(e) => setConfirm(e.target.value)}
                        />
                        <p className="text-xs text-muted-foreground">
                          {picked.password_reset_pending
                            ? "Your password was reset by an admin — choose a new one to sign in."
                            : "First time here — pick a password you will remember."}
                        </p>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={busy}
                      className="label-micro w-full bg-foreground px-4 py-3 text-background hover:opacity-80 disabled:opacity-40"
                    >
                      {busy ? "Please wait" : picked.must_set_password ? "Set password & sign in" : "Sign in"}
                    </button>
                  </>
                )}

                {error && (
                  <p className="border border-foreground px-3 py-2 text-xs" role="alert">
                    {error}
                  </p>
                )}
              </form>
            </>
          )}

          {path !== "choose" && (
            <button
              type="button"
              onClick={() => {
                setPath("choose");
                setError(null);
                setPicked(null);
              }}
              className="mt-6 w-full text-center text-xs text-muted-foreground underline underline-offset-4"
            >
              Back
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
