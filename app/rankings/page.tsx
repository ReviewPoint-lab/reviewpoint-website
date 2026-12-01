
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
};

type Review = {
  company_id: string;
  rating: number;
};

type Ranking = {
  company: Company;
  count: number;
  average: number;
};

export default function Rankings() {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadRankings() {
      const supabase = createClient();

      const [companyResult, reviewResult] = await Promise.all([
        supabase
          .from("companies")
          .select("id, slug, name, category, country"),

        supabase
          .from("reviews")
          .select("company_id, rating")
          .eq("status", "published"),
      ]);

      if (companyResult.error || reviewResult.error) {
        setError("Could not load company rankings. Please refresh.");
        setLoading(false);
        return;
      }

      const companies = (companyResult.data || []) as Company[];
      const reviews = (reviewResult.data || []) as Review[];

      const results = companies
        .map((company) => {
          const companyReviews = reviews.filter(
            (review) => review.company_id === company.id
          );

          const count = companyReviews.length;

          const total = companyReviews.reduce(
            (sum, review) => sum + review.rating,
            0
          );

          return {
            company,
            count,
            average: count > 0 ? total / count : 0,
          };
        })
        .filter((item) => item.count > 0)
        .sort((a, b) => b.average - a.average || b.count - a.count);

      setRankings(results);
      setLoading(false);
    }

    loadRankings();
  }, []);

  return (
    <main className="page">
      <div className="wrap">
        <h1>Top Companies</h1>

        <p className="sub">
          Discover the highest-rated companies on ReviewPoint,
          based on published customer reviews.
        </p>

        {loading && <p>Loading company rankings...</p>}

        {error && <p className="notice">{error}</p>}

        {!loading && !error && rankings.length === 0 && (
          <p>No published company reviews yet.</p>
        )}

        {!loading && !error && rankings.length > 0 && (
          <div className="grid">
            {rankings.map((item, index) => (
              <Link
                href={`/companies/${item.company.slug}`}
                className="card"
                key={item.company.id}
              >
                <h2>#{index + 1} {item.company.name}</h2>

                <p className="category">
                  {item.company.category}
                </p>

                <p className="muted">
                  {item.company.country}
                </p>

                <h3>⭐ {item.average.toFixed(1)}/5</h3>

                <p className="muted">
                  {item.count} published{" "}
                  {item.count === 1 ? "review" : "reviews"}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
