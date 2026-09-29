import type { ChildProfile, ProfileRepository } from "@/interfaces/profiles";
import { AgeYearsSchema, type ChildProfileInput } from "@/schemas/profile";
import type { Db } from "./client";

const toChild = (row: {
  id: string;
  nickname: string;
  age_years: number;
  preferences: string;
}): ChildProfile => ({
  id: row.id,
  nickname: row.nickname,
  ageYears: AgeYearsSchema.parse(row.age_years),
  preferences: row.preferences,
});

export class SupabaseProfileRepository implements ProfileRepository {
  constructor(private readonly db: Db) {}

  async listChildren(parentId: string) {
    const { data, error } = await this.db
      .from("child_profiles")
      .select("id, nickname, age_years, preferences")
      .eq("parent_id", parentId)
      .order("created_at");
    if (error) throw new Error(`Could not list child profiles: ${error.message}`);
    return data.map(toChild);
  }

  async getChild(childId: string) {
    const { data, error } = await this.db
      .from("child_profiles")
      .select("id, nickname, age_years, preferences")
      .eq("id", childId)
      .maybeSingle();
    if (error) throw new Error(`Could not read child profile: ${error.message}`);
    return data ? toChild(data) : null;
  }

  async createChild(parentId: string, input: ChildProfileInput) {
    const { data, error } = await this.db
      .from("child_profiles")
      .insert({
        parent_id: parentId,
        nickname: input.nickname,
        age_years: input.ageYears,
        preferences: input.preferences,
      })
      .select("id, nickname, age_years, preferences")
      .single();
    if (error) throw new Error(`Could not create child profile: ${error.message}`);
    return toChild(data);
  }

  async latestConsent(parentId: string) {
    const { data, error } = await this.db
      .from("consents")
      .select("providers")
      .eq("parent_id", parentId)
      .order("accepted_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(`Could not read consent: ${error.message}`);
    return data?.providers ?? null;
  }

  async recordConsent(parentId: string, providers: string[]) {
    const { error } = await this.db.from("consents").insert({ parent_id: parentId, providers });
    if (error) throw new Error(`Could not record consent: ${error.message}`);
  }

  async isOperator(parentId: string) {
    const { data } = await this.db.from("parents").select("is_operator").eq("id", parentId).maybeSingle();
    return data?.is_operator ?? false;
  }
}
