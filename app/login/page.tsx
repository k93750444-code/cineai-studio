"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/`;
      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo }
      });
      if (authError) throw authError;
      setMessage("Check your email for a secure sign-in link. You can return here after opening it.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the sign-in link.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="login-mark">C</div>
        <p className="login-eyebrow">CINEAI STUDIO</p>
        <h1>Sign in to your studio</h1>
        <p className="login-copy">Use your email to receive a secure, password-free sign-in link.</p>
        <form onSubmit={sendLink}>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          <button type="submit" disabled={busy || !email.trim()}>{busy ? "Sending link…" : "Email me a sign-in link"}</button>
        </form>
        {message && <p className="login-success" role="status">{message}</p>}
        {error && <p className="login-error" role="alert">{error}</p>}
        <Link href="/">Back to CineAI Studio</Link>
      </section>
    </main>
  );
}
