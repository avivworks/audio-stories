import Link from "next/link";
import { strings } from "@/ui/strings/en";
import { requireConsentedParent } from "../_server/session";
import { signOut } from "./actions";
import { AddChildForm } from "./add-child-form";

export default async function ParentHome() {
  const { parentId, profiles } = await requireConsentedParent();
  const [children, operator] = await Promise.all([
    profiles.listChildren(parentId),
    profiles.isOperator(parentId),
  ]);
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{strings.parent.title}</h1>
        {operator && (
          <Link href="/operator" className="text-sm underline">
            {strings.operator.title}
          </Link>
        )}
        <form action={signOut}>
          <button className="text-sm underline">{strings.parent.signOut}</button>
        </form>
      </header>
      {children.length === 0 ? (
        <p>{strings.parent.empty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {children.map((child) => (
            <li key={child.id}>
              <Link
                href={`/parent/children/${child.id}`}
                className="block rounded border p-4 hover:bg-gray-50"
              >
                <span className="font-medium">{child.nickname}</span> · {child.ageYears}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <AddChildForm />
    </main>
  );
}
