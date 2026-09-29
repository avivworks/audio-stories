import { z } from "zod";

// A child's age in whole years; the MVP targets 3–6 (plan R3).
export const AgeYearsSchema = z.union([z.literal(3), z.literal(4), z.literal(5), z.literal(6)]);
export type AgeYears = z.infer<typeof AgeYearsSchema>;

// The only things a child profile holds (plan R3): no birthdate, photo or location.
export const ChildProfileInputSchema = z.strictObject({
  nickname: z.string().trim().min(1).max(40),
  ageYears: AgeYearsSchema,
  preferences: z.string().trim().max(500),
});
export type ChildProfileInput = z.infer<typeof ChildProfileInputSchema>;
