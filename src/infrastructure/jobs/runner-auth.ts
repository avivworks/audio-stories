import { timingSafeEqual } from "node:crypto";

// Checks the runner route's bearer secret in constant time.
export function isAuthorizedRunnerCall(authorization: string | null, secret: string | undefined): boolean {
  if (!secret || !authorization?.startsWith("Bearer ")) return false;
  const given = Buffer.from(authorization.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
