import type { Metadata } from "next";
import { KeyValueForm } from "@/components/admin/key-value-form";
import { TEXT_FIELDS, TEXT_GROUPS } from "@/lib/admin-fields";
import { requireAdmin } from "@/lib/auth";
import { saveTexts } from "../../actions/content";

export const metadata: Metadata = { title: "ტექსტები" };

export default async function TextsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("texts").select("key, value");
  // Never show an empty form on a failed read: saving it would overwrite every text with "".
  if (error) throw new Error(`Could not load texts: ${error.message}`);
  const stored = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  const initial = Object.fromEntries(
    TEXT_FIELDS.flatMap((f) => [
      [f.key, stored[f.key] ?? ""],
      ...(f.visibleKey ? [[f.visibleKey, stored[f.visibleKey] === "0" ? "0" : "1"]] : []),
    ]),
  );

  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">ტექსტები</h1>
      <p className="mb-6 text-sm text-muted">
        ცარიელი ველის ნაცვლად საიტზე სტანდარტული ტექსტი გამოჩნდება (სლოგანის გარდა — ის ცარიელი დარჩება).
      </p>
      <KeyValueForm
        // TextField already has the shape KeyValueForm expects.
        groups={TEXT_GROUPS}
        initial={initial}
        save={saveTexts}
      />
    </>
  );
}
