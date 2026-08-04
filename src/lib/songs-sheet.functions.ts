import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const importSongsFromSheet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const m = await import("@/lib/members.server");
    await m.assertAdmin(context.supabase, context.userId);

    const lovableKey = process.env["LOVABLE_API_KEY"];
    const connKey = process.env["GOOGLE_SHEETS_API_KEY"];
    if (!lovableKey || !connKey)
      throw new Error("Google Sheets is not connected yet. Connect it in the project settings.");

    const { data: config } = await context.supabase
      .from("song_source_config")
      .select("*")
      .limit(1)
      .maybeSingle();
    if (!config?.spreadsheet_id) throw new Error("Add a Google Sheet link first.");

    const url = `https://connector-gateway.lovable.dev/google_sheets/v4/spreadsheets/${config.spreadsheet_id}/values/${config.sheet_range}`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": connKey,
      },
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`Sheets request failed [${res.status}]: ${body}`);
      throw new Error(`Google Sheets request failed [${res.status}]: ${body}`);
    }
    const payload = (await res.json()) as { values?: string[][] };
    const values = payload.values ?? [];
    if (values.length < 2) return { imported: 0, updated: 0, errors: ["The sheet has no rows."] };

    const header = (values[0] ?? []).map((h) => h.trim().toLowerCase());
    const idx = (name: string) => header.indexOf(name.trim().toLowerCase());
    const iTitle = idx(config.col_title);
    const iAuthor = idx(config.col_author);
    const iKey = idx(config.col_key);
    const iLyrics = idx(config.col_lyrics);
    if (iTitle < 0)
      throw new Error(`Column "${config.col_title}" was not found in the sheet header row.`);

    const { data: existing } = await context.supabase.from("songs").select("id,title");
    const byTitle = new Map(
      (existing ?? []).map((s) => [s.title.trim().toLowerCase(), s.id] as const),
    );

    const errors: string[] = [];
    let imported = 0;
    let updated = 0;

    for (let r = 1; r < values.length; r++) {
      const row = values[r] ?? [];
      const title = (row[iTitle] ?? "").trim();
      if (!title) continue;
      const record = {
        title,
        author: iAuthor >= 0 ? (row[iAuthor] ?? "").trim() : "",
        default_key: iKey >= 0 ? (row[iKey] ?? "").trim() : "",
        lyrics: iLyrics >= 0 ? (row[iLyrics] ?? "") : "",
      };
      const id = byTitle.get(title.toLowerCase());
      const { error } = id
        ? await context.supabase.from("songs").update(record).eq("id", id)
        : await context.supabase.from("songs").insert(record);
      if (error) errors.push(`Row ${r + 1}: ${error.message}`);
      else if (id) updated += 1;
      else imported += 1;
    }

    await context.supabase
      .from("song_source_config")
      .update({ last_import_at: new Date().toISOString() })
      .eq("id", config.id);

    return { imported, updated, errors };
  });
