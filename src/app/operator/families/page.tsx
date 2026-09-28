import { serviceDb } from "@/infrastructure/composition";
import { strings } from "@/ui/strings/en";
import { requireOperator } from "../../_server/session";
import { setTagAction } from "../actions";

const TAGS = ["existing_device_user", "cohort_english", "cohort_hebrew"] as const;

export default async function FamiliesPage() {
  const { db } = await requireOperator();
  // Emails live in the auth schema, readable only with the service client (after the operator check).
  const { data: users } = await serviceDb().auth.admin.listUsers({ perPage: 1000 });
  const { data: parents } = await db.from("parents").select("id, is_operator").eq("is_operator", false);
  const { data: tags } = await db.from("family_tags").select("parent_id, tag");
  const email = new Map(users.users.map((user) => [user.id, user.email ?? user.id]));
  const has = (parentId: string, tag: string) =>
    tags?.some((t) => t.parent_id === parentId && t.tag === tag) ?? false;
  const t = strings.operator;

  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{t.families}</h1>
      <p>{t.familiesIntro}</p>
      <ul className="flex flex-col gap-3">
        {(parents ?? []).map((parent) => (
          <li key={parent.id} className="flex flex-col gap-2 rounded border p-3">
            <span className="font-medium">{email.get(parent.id)}</span>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((tag) => {
                const on = has(parent.id, tag);
                return (
                  <form key={tag} action={setTagAction}>
                    <input type="hidden" name="parentId" value={parent.id} />
                    <input type="hidden" name="tag" value={tag} />
                    <input type="hidden" name="on" value={String(!on)} />
                    <button
                      aria-pressed={on}
                      className={`rounded-full border px-3 py-1 text-sm ${on ? "bg-indigo-600 text-white" : ""}`}
                    >
                      {t.tags[tag]}
                    </button>
                  </form>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
