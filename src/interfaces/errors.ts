// Failure types every port returns, so callers can tell them apart (plan R31).

// The provider could not complete the call. `retryable` covers rate limits, timeouts and 5xx.
export interface ProviderFailure {
  kind: "provider";
  code: "unavailable" | "rate_limited" | "rejected" | "refused";
  retryable: boolean;
  message: string;
}

// The provider answered, but the content does not satisfy our contract.
export interface ValidationFailure {
  kind: "validation";
  message: string;
  details: string[];
}
