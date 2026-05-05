import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthCard } from "../components/AuthCard";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { useToast } from "../context/ToastContext";
import { useApiErrorHandler, useAsyncStatus } from "../hooks/useApiErrorHandler";
import { authApi } from "../lib/authApi";
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from "../lib/validators";

type Phase = "request" | "complete";

export function ResetPasswordPage() {
  const { push } = useToast();
  const handleApiError = useApiErrorHandler();
  const { loading, setLoading, success, setSuccess, errors, setErrors } =
    useAsyncStatus();

  const [phase, setPhase] = useState<Phase>("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  function clearFieldError(name: string) {
    if (errors[name]) {
      setErrors((prev) => {
        const { [name]: _, ...rest } = prev;
        return rest;
      });
    }
  }

  function onBlur(name: string) {
    let message: string | null = null;
    if (name === "email") message = validateEmail(email);
    else if (name === "newPassword") message = validatePassword(password);
    else if (name === "confirmPassword")
      message = validateConfirmPassword(password, confirmPassword);
    else if (name === "token" && !token.trim())
      message = "Reset token is required.";
    if (message) setErrors((prev) => ({ ...prev, [name]: message! }));
  }

  async function onSubmitRequest(e: FormEvent) {
    e.preventDefault();
    const emailErr = validateEmail(email);
    if (emailErr) {
      setErrors({ email: emailErr });
      return;
    }
    setLoading(true);
    try {
      const data = await authApi.requestPasswordReset(email.trim());
      setSuccess(
        data.message ??
          "If the email is registered, a password reset link has been sent.",
      );
      setPhase("complete");
    } catch (err) {
      const fieldErrors = handleApiError(err);
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
    } finally {
      setLoading(false);
    }
  }

  async function onSubmitComplete(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    const emailErr = validateEmail(email);
    const pwErr = validatePassword(password);
    const confirmErr = validateConfirmPassword(password, confirmPassword);
    if (emailErr) next.email = emailErr;
    if (!token.trim()) next.token = "Reset token is required.";
    if (pwErr) next.newPassword = pwErr;
    if (confirmErr) next.confirmPassword = confirmErr;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      await authApi.completePasswordReset(email.trim(), token.trim(), password);
      push("Password updated. You can sign in now.", "success");
      setSuccess("Password updated. You can sign in now.");
    } catch (err) {
      const fieldErrors = handleApiError(err);
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Reset password"
      subtitle={
        phase === "request"
          ? "Enter your email and we'll send you a reset link."
          : "Paste the token from the email and choose a new password."
      }
      footer={
        <div className="flex items-center justify-between">
          <Link to="/login" className="text-indigo-600 hover:underline">
            Back to sign in
          </Link>
          {phase === "complete" && (
            <button
              type="button"
              className="text-indigo-600 hover:underline"
              onClick={() => {
                setPhase("request");
                setSuccess(null);
                setErrors({});
              }}
            >
              Resend email
            </button>
          )}
        </div>
      }
    >
      {success && (
        <div
          role="status"
          className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {success}
        </div>
      )}

      {phase === "request" ? (
        <form noValidate onSubmit={onSubmitRequest} className="flex flex-col gap-4">
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              clearFieldError("email");
              setEmail(e.target.value);
            }}
            onBlur={() => onBlur("email")}
            error={errors.email}
          />
          <Button type="submit" fullWidth loading={loading}>
            Send reset link
          </Button>
        </form>
      ) : (
        <form noValidate onSubmit={onSubmitComplete} className="flex flex-col gap-4">
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              clearFieldError("email");
              setEmail(e.target.value);
            }}
            onBlur={() => onBlur("email")}
            error={errors.email}
          />
          <TextField
            label="Reset token"
            type="text"
            autoComplete="one-time-code"
            value={token}
            onChange={(e) => {
              clearFieldError("token");
              setToken(e.target.value);
            }}
            onBlur={() => onBlur("token")}
            error={errors.token}
          />
          <TextField
            label="New password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              clearFieldError("newPassword");
              setPassword(e.target.value);
            }}
            onBlur={() => onBlur("newPassword")}
            error={errors.newPassword}
            hint="At least 8 characters, including 1 uppercase letter and 1 number."
          />
          <TextField
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              clearFieldError("confirmPassword");
              setConfirmPassword(e.target.value);
            }}
            onBlur={() => onBlur("confirmPassword")}
            error={errors.confirmPassword}
          />
          <Button type="submit" fullWidth loading={loading}>
            Update password
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
