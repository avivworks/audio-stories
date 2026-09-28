import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { createServiceClient, type Db } from "@/infrastructure/supabase/client";
import type { Database } from "@/infrastructure/supabase/database.types";

const url = () => process.env.TEST_SUPABASE_URL!;

export const admin = (): Db => createServiceClient(url(), process.env.TEST_SUPABASE_SERVICE_ROLE_KEY!);

export interface TestParent {
  id: string;
  db: Db;
}

// Creates an auth user (and, through the trigger, a parent row) and returns a signed-in client.
export async function createParent(options: { operator?: boolean } = {}): Promise<TestParent> {
  const email = `parent-${randomUUID()}@example.test`;
  const password = `pw-${randomUUID()}`;
  const service = admin();
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  if (options.operator) {
    const { error: flagError } = await service
      .from("parents")
      .update({ is_operator: true })
      .eq("id", data.user.id);
    if (flagError) throw flagError;
  }
  const db = createClient<Database>(url(), process.env.TEST_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: signInError } = await db.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, db };
}

export async function createChild(parent: TestParent, nickname = "Noa") {
  const { data, error } = await parent.db
    .from("child_profiles")
    .insert({ parent_id: parent.id, nickname, age_years: 4 })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}
