import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient } from "@/infrastructure/supabase/session";

const ALLOWED_TYPES: EmailOtpType[] = ["email", "invite", "magiclink"];

// Verifies the one-time token from an invite or sign-in email and starts the session.
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const next = url.searchParams.get("next");
  // Only same-site paths, never an absolute URL from the link.
  const destination = next?.startsWith("/") && !next.startsWith("//") ? next : "/parent";

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const db = await createSessionClient();
    const { error } = await db.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL(destination, url.origin));
  }
  return NextResponse.redirect(new URL("/sign-in?error=link", url.origin));
}
