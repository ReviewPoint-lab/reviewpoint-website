
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";

export default function AddCompanyPage() {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [slug, setSlug] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const router = useRouter();

  function createSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!name.trim() || !category.trim()) {
      setError("Please enter the company name and category.");
      return;
    }

    const finalSlug = slug.trim() || createSlug(name);

    if (!finalSlug) {
      setError("Please enter a valid company name.");
      return;
    }

    setSaving(true);

    const supabase = createClient();

    const { data: admin, error: adminError } =
      await supabase.rpc("is_admin");

    if (adminError || !admin) {
      setError("You do not have administrator access.");
      setSaving(false);
      return;
    }

    const { error: insertError } = await supabase
      .from("companies")
      .insert({
        name: name.trim(),
        category: category.trim(),
        slug: finalSlug,
      });

    if (insertError) {
      setError(insertError.message);
      setSaving(false);
      return;
    }

    setMessage("Company added successfully!");
    setName("");
    setCategory("");
    setSlug("");
    setSaving(false);
  }

  return (
    <main className="page">
      <div className="wrap">
        <h1>Add a Company</h1>

        <p className="sub">
          Register a new company on ReviewPoint.
        </p>

        <p>
          <Link className="link" href="/admin">
            Back to Admin Dashboard
          </Link>
        </p>

        {message && <div className="notice">{message}</div>}
        {error && <div className="notice">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label>Company name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSlug(createSlug(e.target.value));
            }}
            placeholder="Enter company name"
            required
          />

          <label>Company category</label>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Example: Airline, Bank, Hotel"
            required
          />

          <label>Company URL slug</label>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="company-name"
            required
          />

          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
            style={{ marginTop: 20 }}
          >
            {saving ? "Adding company..." : "Add Company"}
          </button>
        </form>
      </div>
    </main>
  );
}
