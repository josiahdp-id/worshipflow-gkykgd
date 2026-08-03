import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ROLE_LABEL, SELF_SERVE_ROLES, type AppRole } from "@/hooks/use-auth";
import logoAsset from "@/assets/worship-flow-logo.png.asset.json";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — Worship Flow" },
      { name: "description", content: "Sign in or create an account to plan and read worship services." },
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

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [role, setRole] = useState<AppRole>("singer");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "signup") {
        const { error: err } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: displayName || email.split("@")[0], role },
          },
        });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      }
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
          <p className="label-micro text-muted-foreground">
            {mode === "signin" ? "Sign in" : "Create account"}
          </p>
          <h1 className="mt-3 text-2xl font-medium tracking-tight">
            {mode === "signin" ? "Welcome back" : "Join the team"}
          </h1>

          <form onSubmit={submit} className="mt-8 space-y-5">
            {mode === "signup" && (
              <div className="space-y-2">
                <label className="label-micro block" htmlFor="name">
                  Display name
                </label>
                <input
                  id="name"
                  className={inputClass}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Maria Santos"
                />
              </div>
            )}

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
              <label className="label-micro block" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={6}
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {mode === "signup" && (
              <div className="space-y-2">
                <span className="label-micro block">Your role</span>
                <div className="grid grid-cols-3 border border-border">
                  {SELF_SERVE_ROLES.map((r) => (
                    <button
                      type="button"
                      key={r}
                      onClick={() => setRole(r)}
                      className={`label-micro border-border px-2 py-3 not-last:border-r ${
                        role === r ? "bg-foreground text-background" : "hover:bg-accent"
                      }`}
                    >
                      {ROLE_LABEL[r]}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  The first account created becomes the Admin. Committee access is granted by an
                  admin.
                </p>
              </div>
            )}

            {error && (
              <p className="border border-foreground px-3 py-2 text-xs" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="label-micro w-full bg-foreground px-4 py-3 text-background transition-opacity hover:opacity-80 disabled:opacity-40"
            >
              {busy ? "Please wait" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError(null);
            }}
            className="mt-6 w-full text-center text-xs text-muted-foreground underline underline-offset-4"
          >
            {mode === "signin" ? "No account? Create one" : "Already have an account? Sign in"}
          </button>
        </div>
      </main>
    </div>
  );
}
