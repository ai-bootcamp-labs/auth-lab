import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthCard } from "../components/AuthCard";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useApiErrorHandler, useAsyncStatus } from "../hooks/useApiErrorHandler";
import {
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from "../lib/validators";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();
  const handleApiError = useApiErrorHandler();
  const { loading, setLoading, errors, setErrors } = useAsyncStatus();

  const [email, setEmail] = useState("");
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

  function onBlur(name: "email" | "password" | "confirmPassword") {
    let message: string | null = null;
    if (name === "email") message = validateEmail(email);
    else if (name === "password") message = validatePassword(password);
    else message = validateConfirmPassword(password, confirmPassword);
    if (message) setErrors((prev) => ({ ...prev, [name]: message! }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    const emailErr = validateEmail(email);
    const pwErr = validatePassword(password);
    const confirmErr = validateConfirmPassword(password, confirmPassword);
    if (emailErr) next.email = emailErr;
    if (pwErr) next.password = pwErr;
    if (confirmErr) next.confirmPassword = confirmErr;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      await register(email.trim(), password);
      push("Your account is ready. Welcome!", "success");
      navigate("/", { replace: true });
    } catch (err) {
      const fieldErrors = handleApiError(err);
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="It only takes a minute."
      footer={
        <span>
          Already have an account?{" "}
          <Link to="/login" className="text-indigo-600 hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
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
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            clearFieldError("password");
            setPassword(e.target.value);
          }}
          onBlur={() => onBlur("password")}
          error={errors.password}
          hint="At least 8 characters, including 1 uppercase letter and 1 number."
        />
        <TextField
          label="Confirm password"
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
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}
