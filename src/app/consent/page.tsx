import { AI_PROVIDERS } from "@/infrastructure/providers";
import { strings } from "@/ui/strings/en";
import { requireParent } from "../_server/session";
import { accept } from "./actions";

export default async function ConsentPage() {
  await requireParent();
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">{strings.consent.title}</h1>
      <p>{strings.consent.intro}</p>
      <ul className="list-disc pl-6">
        {AI_PROVIDERS.map((provider) => (
          <li key={provider}>{provider}</li>
        ))}
      </ul>
      <form action={accept}>
        <button className="rounded bg-indigo-600 px-4 py-2 font-medium text-white">
          {strings.consent.accept}
        </button>
      </form>
    </main>
  );
}
