
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

type Company = {
  id: string;
  name: string;
  slug: string;
  category: string;
};

export default function ManageCompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadCompanies() {
    setLoading(true);
    setError("");

    const supabase = createClient();

    const { data: admin, error: adminError } =
      await supabase.rpc("is_admin");

    if (adminError || !admin) {
      setError("You do not have administrator access.");
      setLoading(false);
      return;
    }

    const { data, error: companyError } = await supabase
      .from("companies")
      .select("id, name, slug, category")
      .order("name");

    if (companyError) {
      setError(companyError.message);
      setLoading(false);
      return;
    }

    setCompanies((data || []) as Company[]);
    setLoading(false);
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  function startEditing(company: Company) {
    setEditingId(company.id);
    setEditName(company.name);
    setEditCategory(company.category);
    setEditSlug(company.slug);
    setMessage("");
    setError("");
  }

  async function saveCompany(id: string) {
    setError("");
    setMessage("");

    if (!editName.trim() || !editCategory.trim() || !editSlug.trim()) {
      setError("Please complete all company fields.");
      return;
    }

    const supabase = createClient();

    setSaving(true);

    const { data: admin, error: adminError } =
      await supabase.rpc("is_admin");

    if (adminError || !admin) {
      setError("You do not have administrator access.");
      setSaving(false);
      return;
    }

    const { error: updateError } = await supabase
      .from("companies")
      .update({
        name: editName.trim(),
        category: editCategory.trim(),
        slug: editSlug.trim().toLowerCase(),
      })
      .eq("id", id);

    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }

    setMessage("Company updated successfully!");
    setEditingId(null);
    setSaving(false);
    await loadCompanies();
  }

  const filteredCompanies = companies.filter((company) => {
    const query = search.trim().toLowerCase();

    return (
      !query ||
      company.name.toLowerCase().includes(query) ||
      company.category.toLowerCase().includes(query)
    );
  });

  if (loading) {
    return (
      <main className="page">
        <div className="wrap">Loading companies...</div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="wrap">
        <h1>Company Management</h1>

        <p className="sub">
          View and manage registered ReviewPoint companies.
        </p>

        <p>
          <Link className="link" href="/admin">
            Back to Admin Dashboard
          </Link>
        </p>

        <p>
          <Link className="link" href="/admin/companies">
            Add a New Company
          </Link>
        </p>

        {error && <div className="notice">{error}</div>}
        {message && <div className="notice">{message}</div>}

        <h2>Registered companies ({filteredCompanies.length})</h2>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by company name or category..."
          style={{
            display: "block",
            width: "100%",
            maxWidth: 500,
            padding: 12,
            margin: "12px 0 20px",
          }}
        />

        <button
          className="btn btn-outline"
          onClick={loadCompanies}
          style={{ marginBottom: 20 }}
        >
          Refresh companies
        </button>

        {filteredCompanies.length === 0 ? (
          <p>No companies found.</p>
        ) : (
          filteredCompanies.map((company) => (
            <article
              key={company.id}
              className="company-hero"
              style={{ marginBottom: 20, padding: 20 }}
            >
              {editingId === company.id ? (
                <>
                  <h3>Edit Company</h3>

                  <label>Company name</label>
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    style={{ display: "block", width: "100%", padding: 10, marginBottom: 12 }}
                  />

                  <label>Category</label>
                  <input
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    style={{ display: "block", width: "100%", padding: 10, marginBottom: 12 }}
                  />

                  <label>URL slug</label>
                  <input
                    value={editSlug}
                    onChange={(e) => setEditSlug(e.target.value)}
                    style={{ display: "block", width: "100%", padding: 10, marginBottom: 12 }}
                  />

                  <button
                    className="btn btn-primary"
                    disabled={saving}
                    onClick={() => saveCompany(company.id)}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    className="btn btn-outline"
                    onClick={() => setEditingId(null)}
                    style={{ marginLeft: 10 }}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <h3>{company.name}</h3>

                  <p>
                    <strong>Category:</strong> {company.category}
                  </p>

                  <p>
                    <strong>URL slug:</strong> {company.slug}
                  </p>

                  <button
                    className="btn btn-primary"
                    onClick={() => startEditing(company)}
                  >
                    Edit Company
                  </button>
                </>
              )}
            </article>
          ))
        )}
      </div>
    </main>
  );
}
