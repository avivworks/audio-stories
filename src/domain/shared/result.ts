export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

// Product or business rule violation, as opposed to a provider or validation failure.
export interface BusinessError {
  kind: "business";
  code: string;
  message: string;
}
