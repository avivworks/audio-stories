// Invites a pilot parent by email (plan R1). Run by the operator:
//   node --env-file=.env.local --experimental-strip-types scripts/invite-parent.ts parent@example.com [--operator]
// Public sign-up is disabled, so this is the only way to create an account.
import { createClient } from "@supabase/supabase-js";

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error("Usage: invite-parent.ts <email> [--operator]");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const { data, error } = await admin.auth.admin.inviteUserByEmail(email);
if (error) {
  console.error(`Could not invite ${email}: ${error.message}`);
  process.exit(1);
}
if (flag === "--operator") {
  const { error: flagError } = await admin
    .from("parents")
    .update({ is_operator: true })
    .eq("id", data.user.id);
  if (flagError) {
    console.error(`Invited, but could not mark as operator: ${flagError.message}`);
    process.exit(1);
  }
}
console.log(`Invited ${email}${flag === "--operator" ? " as operator" : ""}.`);
