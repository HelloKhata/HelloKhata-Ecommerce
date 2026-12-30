import { z } from "zod";

export const POLICY_IDS = ["returns", "delivery", "privacy", "terms"] as const;
export type PolicyId = (typeof POLICY_IDS)[number];

export const MAX_POLICY_LENGTH = 8000;
const text = z.string().trim().max(MAX_POLICY_LENGTH);

/** Plain text of each policy page. An empty one is not shown in the shop. */
export const policiesSchema = z.object({
  returns: text,
  delivery: text,
  privacy: text,
  terms: text,
} satisfies Record<PolicyId, typeof text>);
export type Policies = z.infer<typeof policiesSchema>;

/** Null until the merchant saves them for the first time. */
export const readPolicies = (saved: unknown): Policies | null =>
  policiesSchema.nullable().catch(null).parse(saved);

/** Pages that the shop links to. */
export const listPolicies = (policies: Policies | null): PolicyId[] =>
  POLICY_IDS.filter((id) => policies?.[id]);
