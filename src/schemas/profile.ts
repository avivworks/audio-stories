import { z } from "zod";

// A child's age in whole years; the MVP targets 3–6 (plan R3).
export const AgeYearsSchema = z.union([z.literal(3), z.literal(4), z.literal(5), z.literal(6)]);
export type AgeYears = z.infer<typeof AgeYearsSchema>;
