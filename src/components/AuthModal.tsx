import React, { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
  } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
      } else if (mode === "signup") {
        await signUpWithEmail(name, email, password);
      } else {
        await resetPassword(email);
        setNotice("Password reset email sent. Check your inbox.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={closeAuthModal}
      />
      <div className="relative z-10 w-full max-w-md bg-white p-8 text-[#111111] shadow-2xl">
        <div className="flex items-start justify-between border-b border-neutral-200 pb-4">
          <div>
            <p className="text-[9.5px] font-medium tracking-[0.2em] text-neutral-500 uppercase">
              DIRTY ORGANICS · ACCOUNT
            </p>
            <h2 className="font-display mt-1 text-lg font-extrabold tracking-tight uppercase">
              {mode === "signin"
                ? "SIGN IN"
                : mode === "signup"
                ? "CREATE PROFILE"
                : "RESET PASSWORD"}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close sign in modal"
            className="rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-neutral-600">
          {mode === "signin"
            ? "Access your serialized pieces, live order tracking, and submit portraits to The Dirty Archive."
            : mode === "signup"
            ? "Create your Dirty Organics profile to track your numbered pieces and join The Dirty Archive."
            : "Enter your account email and we will send a password reset link."}
        </p>

        {mode !== "reset" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="mt-5 flex w-full items-center justify-center gap-2.5 border border-neutral-300 bg-white py-2.5 text-[11px] font-semibold tracking-[0.12em] text-black uppercase transition hover:border-black hover:bg-neutral-50 disabled:opacity-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.14 7.24 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.03 14.04A7.19 7.19 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.04A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.04 5.18l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.86 1.04 6.82l3.99 3.14c.98-2.94 3.73-5.21 6.97-5.21z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-[10px] tracking-[0.16em] text-neutral-400 uppercase">
              <span className="h-px flex-1 bg-neutral-200" />
              <span>or</span>
              <span className="h-px flex-1 bg-neutral-200" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Mercer"
                className="mt-1.5 w-full border-b border-neutral-300 py-2 text-sm text-black outline-none focus:border-black"
              />
            </div>
          )}

          <div>
            <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="mt-1.5 w-full border-b border-neutral-300 py-2 text-sm text-black outline-none focus:border-black"
            />
          </div>

          {mode !== "reset" && (
            <div>
              <label className="block text-[10px] font-semibold tracking-[0.16em] text-neutral-500 uppercase">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full border-b border-neutral-300 py-2 text-sm text-black outline-none focus:border-black"
              />
            </div>
          )}

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}
          {notice && <p className="text-xs font-medium text-emerald-700">{notice}</p>}

          <button
            type="submit"
            disabled={busy}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#1c1c1c] py-3 text-[10.5px] font-semibold tracking-[0.18em] text-white uppercase transition hover:bg-black disabled:opacity-50"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {mode === "signin"
              ? "SIGN IN"
              : mode === "signup"
              ? "CREATE PROFILE"
              : "SEND RESET LINK"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between text-[10.5px] text-neutral-500">
          {mode === "signin" ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className="underline underline-offset-4 hover:text-black"
              >
                Create an account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("reset");
                  setError(null);
                }}
                className="hover:text-black"
              >
                Forgot password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className="underline underline-offset-4 hover:text-black"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
