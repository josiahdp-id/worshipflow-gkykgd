import { createFileRoute, Link } from "@tanstack/react-router";
import logoAsset from "@/assets/worship-flow-logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Worship Flow GKY KGD — Plan Services, Liturgy and Songs" },
      {
        name: "description",
        content:
          "A minimalist worship planning tool for admins, committees, worship leaders, singers and musicians of GKY Kelapa Gading",
      },
      { property: "og:title", content: "Worship Flow GKY KGD — Plan Services, Liturgy and Songs" },
      {
        property: "og:description",
        content:
          "A minimalist worship planning tool for admins, committees, worship leaders, singers and musicians of GKY Kelapa Gading",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const ROLES = [
  ["Admin", "Defines service models and their default liturgy components."],
  ["Committee", "Assigns songs and lyrics to Sunday services."],
  ["Worship Leader", "Formats the liturgy and adds notes between components."],
  ["Singer", "Reads the liturgy, toggling leader notes on or off."],
  ["Musician", "Keeps key, style, tempo and tone for every song."],
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="flex items-center justify-between border-b border-border px-6 py-5">
        <img src={logoAsset.url} alt="Worship Flow GKY KGD" className="h-[7.5rem] w-auto" />
        <Link
          to="/auth"
          className="label-micro border border-foreground px-4 py-2 transition-colors hover:bg-foreground hover:text-background"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-4xl px-6">
        <section className="border-b border-border py-24">
          <p className="label-micro text-muted-foreground">Service planning</p>
          <h1 className="mt-6 max-w-3xl text-5xl leading-[1.05] font-medium tracking-tight sm:text-7xl">
            One liturgy. Every role sees exactly what it needs.
          </h1>
          <p className="mt-8 max-w-xl text-base leading-relaxed text-muted-foreground">
            Plan services, assign songs across all three Sunday services, format lyrics and notes,
            and hand each team member their own view.
          </p>
          <div className="mt-10 flex gap-3">
            <Link
              to="/auth"
              className="label-micro bg-foreground px-6 py-3 text-background transition-opacity hover:opacity-80"
            >
              Get started
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 border-b border-border sm:grid-cols-2">
          {ROLES.map(([name, desc], i) => (
            <div
              key={name}
              className={`border-border px-6 py-10 sm:px-8 ${i % 2 === 0 ? "sm:border-r" : ""} ${
                i < ROLES.length - 1 ? "border-b" : ""
              }`}
            >
              <h2 className="label-micro">{name}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{desc}</p>
            </div>
          ))}
        </section>

        <footer className="flex justify-center py-10">
          <img src={logoAsset.url} alt="Worship Flow GKY KGD" className="h-[18rem] w-auto opacity-70" />
        </footer>
      </main>
    </div>
  );
}
