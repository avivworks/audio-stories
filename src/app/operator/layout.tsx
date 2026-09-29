import Link from "next/link";
import { strings } from "@/ui/strings/en";
import { requireOperator } from "../_server/session";

export default async function OperatorLayout({ children }: { children: React.ReactNode }) {
  await requireOperator();
  const t = strings.operator;
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 p-6">
      <nav className="flex flex-wrap gap-4 border-b pb-3 text-sm">
        <span className="font-semibold">{t.title}</span>
        <Link href="/operator" className="underline">
          {t.baselines}
        </Link>
        <Link href="/operator/families" className="underline">
          {t.families}
        </Link>
        <Link href="/operator/metrics" className="underline">
          {t.metrics}
        </Link>
        <Link href="/operator/benchmark" className="underline">
          {t.benchmark}
        </Link>
        <Link href="/parent" className="ml-auto underline">
          {strings.parent.title}
        </Link>
      </nav>
      {children}
    </div>
  );
}
