import { Button } from "../components/Button";
import { useAuth } from "../context/AuthContext";

export function HomePage() {
  const { logout, expiresAt } = useAuth();
  return (
    <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-3xl font-bold">You're signed in</h1>
      <p className="text-slate-600">
        Your session expires at{" "}
        <span className="font-mono">
          {expiresAt ? new Date(expiresAt).toLocaleString() : "—"}
        </span>
        .
      </p>
      <Button variant="secondary" onClick={logout}>
        Sign out
      </Button>
    </div>
  );
}
