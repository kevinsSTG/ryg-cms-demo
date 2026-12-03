import { z } from "zod";

// The admin's forms read their guardrails from the content schema (ADR-0003)
// instead of repeating the numbers, so a limit changed in schema.ts changes
// the form's character count and add buttons with it.

export type TextLimits = { required: boolean; max: number };

/** Whether a text field is required, and its character limit. */
export function textLimits(schema: z.ZodString): TextLimits {
  return { required: (schema.minLength ?? 0) > 0, max: schema.maxLength ?? Infinity };
}

export type CountLimits = { min: number; max: number };

const countCache = new WeakMap<z.ZodArray, CountLimits>();

/** The fewest and most items a list may hold. */
export function countLimits(schema: z.ZodArray): CountLimits {
  let limits = countCache.get(schema);
  if (!limits) {
    const json = z.toJSONSchema(schema, { unrepresentable: "any" }) as { minItems?: number; maxItems?: number };
    limits = { min: json.minItems ?? 0, max: json.maxItems ?? Infinity };
    countCache.set(schema, limits);
  }
  return limits;
}
