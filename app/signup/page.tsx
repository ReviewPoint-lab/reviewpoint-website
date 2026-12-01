
"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");

    if (password !== confirmPassword) {
      setMsg("Passwords do not match. Please try again.");
      return;
    }

    setBusy(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name },
        },
      });

      if (error) throw error;

      setMsg(
        "Account request submitted. Check your email for a verification link if email confirmation is enabled."
      );
    } catch (err) {
      setMsg(
        err instanceof Error
          ? err.message
          : "Could not create account. Check your Supabase setup."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <form className="form" onSubmit={submit}>
        <h1 style={{ fontSize: 29, marginTop: 0 }}>
          Create your account
        </h1>

        <p className="sub">
          Join ReviewPoint and share genuine customer experiences.
        </p>

        <div className="field">
          <label>Full name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
          />
        </div>

        <div className="field">
          <label>Email address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div className="field">
          <label>Password</label>
          <input
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
        </div>

        <div className="field">
          <label>Confirm password</label>
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Enter your password again"
          />
        </div>

        <button
          className="btn btn-primary"
          style={{ width: "100%" }}
          disabled={busy}
        >
          {busy ? "Creating account..." : "Create free account"}
        </button>

        {msg && (
          <p className="notice" style={{ marginTop: 15 }}>
            {msg}
          </p>
        )}

        <p className="muted" style={{ fontSize: 13 }}>
          Already registered?{" "}
          <Link className="link" href="/login">
            Sign in
          </Link>
        </p>
      </form>
    </main>
  );
}
