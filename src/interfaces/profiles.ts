import type { AgeYears, ChildProfileInput } from "@/schemas/profile";

export interface ChildProfile {
  id: string;
  nickname: string;
  ageYears: AgeYears;
  preferences: string;
}

export interface ProfileRepository {
  listChildren(parentId: string): Promise<ChildProfile[]>;
  getChild(childId: string): Promise<ChildProfile | null>;
  createChild(parentId: string, input: ChildProfileInput): Promise<ChildProfile>;
  // The providers named in the parent's most recent consent, or null if they never consented.
  latestConsent(parentId: string): Promise<string[] | null>;
  recordConsent(parentId: string, providers: string[]): Promise<void>;
  isOperator(parentId: string): Promise<boolean>;
}
