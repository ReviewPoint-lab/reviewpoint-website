
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Turnstile } from "@marsidev/react-turnstile";
import { createClient } from "@/lib/supabase";

type Company = {
  id: string;
  name: string;
  slug: string;
};

export default function WriteReview() {
  const [company, setCompany] = useState<Company | null>(null);
  const [userId, setUserId] = useState("");
  const [rating, setRating] = useState("5");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");

  useEffect(() => {
    async function loadForm() {
      const supabase = createClient();
      const slug = new URLSearchParams(window.location.search).get("company");

      if (!slug) {
        setMessage("No company was selected. Please return to the companies page.");
        setLoading(false);
        return;
      }

      const { data: companyData, error: companyError } = await supabase
        .from("companies")
        .select("id, name, slug")
        .eq("slug", slug)
        .maybeSingle();

      if (companyError || !companyData) {
        setMessage("We could not find this company.");
        setLoading(false);
        return;
      }

      setCompany(companyData);

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setMessage("Please sign in to submit a review.");
      } else {
        setUserId(authData.user.id);
      }

      setLoading(false);
    }

    loadForm();
  }, []);

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!company) {
      setMessage("Company information is missing. Please refresh the page.");
      return;
    }

    if (!turnstileToken) {
      setMessage("Please complete the security check first.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const verification = await fetch("/api/verify-turnstile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: turnstileToken }),
      });

      const verificationResult = await verification.json();

      if (!verification.ok || !verificationResult.success) {
        setMessage("Security check failed. Please try again.");
        setTurnstileToken("");
        return;
      }

      const supabase = createClient();

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setMessage("Your session has expired. Please sign in again.");
        return;
      }

      const { error } = await supabase.from("reviews").insert({
        company_id: company.id,
        user_id: authData.user.id,
        rating: Number(rating),
        title: title.trim(),
        body: body.trim(),
        status: "pending",
      });

      if (error) {
        setMessage("Your review could not be submitted: " + error.message);
        return;
      }

      setTitle("");
      setBody("");
      setRating("5");
      setTurnstileToken("");
      setMessage(
        "Thank you! Your review has been submitted and is waiting for approval."
      );
    } catch {
      setMessage("We could not complete the security check. Please try again.");
      setTurnstileToken("");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="page">
        <div className="wrap">Loading review form...</div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="wrap" style={{ maxWidth: 760 }}>
        <h1>Share your experience</h1>

        {company && (
          <p className="sub">
            Reviewing: <strong>{company.name}</strong>
          </p>
        )}

        {message && (
          <div className="notice" style={{ margin: "20px 0" }}>
            {message}
          </div>
        )}

        {!userId ? (
          <div>
            <p>Please sign in to write a review.</p>
            <Link className="btn btn-primary" href="/login">
              Sign in
            </Link>{" "}
            <Link className="btn btn-outline" href="/signup">
              Create an account
            </Link>
          </div>
        ) : company ? (
          <form onSubmit={submitReview}>
            <div style={{ marginBottom: 18 }}>
              <label htmlFor="rating">Your rating</label>
              <select
                id="rating"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                required
                style={{
                  display: "block",
                  width: "100%",
                  padding: 12,
                  marginTop: 8,
                }}
              >
                <option value="5">5 - Excellent</option>
                <option value="4">4 - Very good</option>
                <option value="3">3 - Average</option>
                <option value="2">2 - Poor</option>
                <option value="1">1 - Very poor</option>
              </select>
            </div>

            <div style={{ marginBottom: 18 }}>
              <label htmlFor="title">Review title</label>
              <input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                maxLength={120}
                placeholder="Summarise your experience"
                style={{
                  display: "block",
                  width: "100%",
                  padding: 12,
                  marginTop: 8,
                }}
              />
            </div>

            <div style={{ marginBottom: 18 }}>
              <label htmlFor="body">Your experience</label>
              <textarea
                id="body"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                minLength={10}
                maxLength={5000}
                rows={7}
                placeholder="Tell us about your genuine experience..."
                style={{
                  display: "block",
                  width: "100%",
                  padding: 12,
                  marginTop: 8,
                }}
              />
            </div>

            <div style={{ marginBottom: 18 }}>
              <p>Please complete this security check:</p>
              <Turnstile
                siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ""}
                onSuccess={(token) => setTurnstileToken(token)}
                onExpire={() => setTurnstileToken("")}
                onError={() => setTurnstileToken("")}
              />
            </div>

            <p className="muted">
              Your review will be checked and approved before it appears publicly.
            </p>

            <button
              className="btn btn-primary"
              type="submit"
              disabled={saving || !turnstileToken}
            >
              {saving ? "Submitting..." : "Submit review"}
            </button>
          </form>
        ) : null}

        <p style={{ marginTop: 25 }}>
          <Link className="link" href="/companies">
            Back to companies
          </Link>
        </p>
      </div>
    </main>
  );
}
