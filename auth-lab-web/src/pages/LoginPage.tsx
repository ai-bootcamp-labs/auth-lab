import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthCard } from "../components/AuthCard";
import { Button } from "../components/Button";
import { TextField } from "../components/TextField";
import { useAuth } from "../context/AuthContext";
import { useApiErrorHandler, useAsyncStatus } from "../hooks/useApiErrorHandler";
import { validateEmail, validatePassword } from "../lib/validators";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const handleApiError = useApiErrorHandler();
  const { loading, setLoading, errors, setErrors } = useAsyncStatus();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function setField(name: string, value: string) {
    if (errors[name]) {
      setErrors((prev) => {
        const { [name]: _, ...rest } = prev;
        return rest;
      });
    }
    if (name === "email") setEmail(value);
    if (name === "password") setPassword(value);
  }

  function onBlur(name: "email" | "password") {
    const message =
      name === "email" ? validateEmail(email) : validatePassword(password);
    if (message) setErrors((prev) => ({ ...prev, [name]: message }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    const emailErr = validateEmail(email);
    const pwErr = validatePassword(password);
    if (emailErr) next.email = emailErr;
    if (pwErr) next.password = pwErr;
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      await login(email.trim(), password);
      const redirectTo = (location.state as { from?: string } | null)?.from ?? "/";
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const fieldErrors = handleApiError(err);
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Sign in"
      subtitle="Welcome back. Enter your credentials to continue."
      footer={
        <div className="flex items-center justify-between">
          <Link to="/reset-password" className="text-indigo-600 hover:underline">
            Forgot password?
          </Link>
          <span>
            New here?{" "}
            <Link to="/register" className="text-indigo-600 hover:underline">
              Create an account
            </Link>
          </span>
        </div>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setField("email", e.target.value)}
          onBlur={() => onBlur("email")}
          error={errors.email}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setField("password", e.target.value)}
          onBlur={() => onBlur("password")}
          error={errors.password}
        />
        <Button type="submit" fullWidth loading={loading}>
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
