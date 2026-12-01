
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Could not sign in. Check your Supabase setup."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <form className="form" onSubmit={submit}>
        <h1 style={{ fontSize: 29, marginTop: 0 }}>Welcome back</h1>
        <p className="sub">Sign in to your ReviewPoint account.</p>

        <div className="field">
          <label>Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <label>Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          className="btn btn-primary"
          style={{ width: "100%" }}
          disabled={busy}
        >
          {busy ? "Signing in..." : "Sign in"}
        </button>

        {msg && (
          <p className="notice" style={{ marginTop: 15 }}>
            {msg}
          </p>
        )}

        <p className="muted" style={{ fontSize: 13 }}>
          New to ReviewPoint?{" "}
          <Link className="link" href="/signup">
            Create an account
          </Link>
        </p>
      </form>
    </main>
  );
}
