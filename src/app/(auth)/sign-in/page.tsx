import { strings } from "@/ui/strings/en";
import { SignInForm } from "./sign-in-form";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">{strings.signIn.title}</h1>
      {error && <p role="alert">{strings.signIn.linkFailed}</p>}
      <p>{strings.signIn.intro}</p>
      <SignInForm />
    </main>
  );
}
