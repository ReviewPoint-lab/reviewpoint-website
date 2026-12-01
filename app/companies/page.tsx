
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

type Company = {
  id: string;
  slug: string;
  name: string;
  category: string;
  country: string | null;
  description: string | null;
  logo_url: string | null;
};

type Review = {
  company_id: string;
  rating: number;
};

export default function Companies() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [reviewCounts, setReviewCounts] = useState<Record<string, number>>({});
  const [averageRatings, setAverageRatings] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCompanies() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("companies")
        .select("id, slug, name, category, country, description, logo_url")
        .order("name");

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      setCompanies(data || []);

      const { data: reviews, error: reviewError } = await supabase
        .from("reviews")
        .select("company_id, rating")
        .eq("status", "published");

      if (reviewError) {
        setError(reviewError.message);
        setLoading(false);
        return;
      }

      const counts: Record<string, number> = {};
      const totals: Record<string, number> = {};

      ((reviews || []) as Review[]).forEach((review) => {
        counts[review.company_id] =
          (counts[review.company_id] || 0) + 1;

        totals[review.company_id] =
          (totals[review.company_id] || 0) + review.rating;
      });

      const averages: Record<string, number> = {};

      Object.keys(counts).forEach((companyId) => {
        averages[companyId] = totals[companyId] / counts[companyId];
      });

      setReviewCounts(counts);
      setAverageRatings(averages);
      setLoading(false);
    }

    loadCompanies();
  }, []);

  const filtered = companies.filter((company) =>
    (company.name + " " + company.category + " " + (company.country || ""))
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="page">
      <div className="wrap">
        <h1>Explore companies</h1>
        <p className="sub">
          Discover and compare companies from around the world.
        </p>

        <input
          className="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search for a company by name..."
          style={{
            width: "100%",
            margin: "25px 0",
            padding: 15,
            border: "1px solid #e5ebef",
            borderRadius: 10,
          }}
        />

        {loading && <p>Loading companies...</p>}
        {error && <p className="notice">Error: {error}</p>}

        {!loading && !error && (
          <>
            <div className="grid">
              {filtered.map((company) => {
                const count = reviewCounts[company.id] || 0;
                const average = averageRatings[company.id];

                return (
                  <Link
                    className="card"
                    href={`/companies/${company.slug}`}
                    key={company.id}
                  >
                    <div className="company-top">
                      <div className="company-logo">
  {company.logo_url ? (
    <img
      src={company.logo_url}
      alt={`${company.name} logo`}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "contain",
        borderRadius: 10,
      }}
    />
  ) : (
    company.name.slice(0, 2).toUpperCase()
  )}
</div>

                      <div>
                        <div className="company-name">{company.name}</div>
                        <div className="category">{company.category}</div>
                        <div className="muted">{company.country}</div>
                      </div>
                    </div>

                    <p className="card-note">
                      {company.description || "Company profile"}
                    </p>

                    <p style={{ marginTop: 12 }}>
                      {count > 0 ? (
                        <>
                          <strong>⭐ {average.toFixed(1)}/5</strong>
                          <span className="muted"> average rating</span>
                        </>
                      ) : (
                        <span className="muted">No ratings yet</span>
                      )}
                    </p>

                    <p className="muted">
                      {count} published {count === 1 ? "review" : "reviews"}
                    </p>
                  </Link>
                );
              })}
            </div>

            {filtered.length === 0 && (
              <div className="empty">
                No companies found. Try another search.
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
