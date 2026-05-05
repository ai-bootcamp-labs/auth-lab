import { useCallback, useState } from "react";
import { ApiRequestError } from "../lib/api";
import { useToast } from "../context/ToastContext";

export type FieldErrors = Record<string, string>;

/**
 * Centralized handler for API errors that maps them onto:
 *  - field-specific errors (400 with details) → returned to caller
 *  - toast notifications (401 / 429 / network / generic)
 */
export function useApiErrorHandler() {
  const { push } = useToast();

  return useCallback(
    (err: unknown): FieldErrors => {
      if (!(err instanceof ApiRequestError)) {
        push("Something went wrong. Please try again.", "error");
        return {};
      }

      switch (err.status) {
        case 400: {
          const fieldErrors: FieldErrors = {};
          if (err.details) {
            for (const [key, msgs] of Object.entries(err.details)) {
              if (msgs && msgs.length > 0) fieldErrors[key.toLowerCase()] = msgs[0];
            }
          }
          if (Object.keys(fieldErrors).length === 0) {
            push(err.message, "error");
          }
          return fieldErrors;
        }
        case 401:
          push("Invalid email or password.", "error");
          return {};
        case 409:
          push(err.message || "That email is already registered.", "error");
          return {};
        case 429:
          push("Too many attempts. Try again in 1 hour.", "warning");
          return {};
        case 0:
          push(err.message, "error");
          return {};
        default:
          push(err.message || "Unexpected error.", "error");
          return {};
      }
    },
    [push],
  );
}

export function useAsyncStatus() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  const reset = useCallback(() => {
    setLoading(false);
    setSuccess(null);
    setErrors({});
  }, []);

  return { loading, setLoading, success, setSuccess, errors, setErrors, reset };
}
