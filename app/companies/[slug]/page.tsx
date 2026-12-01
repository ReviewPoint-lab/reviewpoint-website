
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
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
  id: string;
  user_id: string;
  rating: number;
  title: string;
  body: string;
  created_at: string;
  owner_reply: string | null;
  owner_reply_at: string | null;
};

type Reviewer = {
  id: string;
  full_name: string | null;
};

export default function CompanyPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [company, setCompany] = useState<Company | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewers, setReviewers] = useState<Reviewer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) /
        reviews.length
      : 0;

  useEffect(() => {
    async function loadCompany() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("companies")
        .select(
          "id, slug, name, category, country, description, logo_url"
        )
        .eq("slug", slug)
        .maybeSingle();

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      if (!data) {
        setCompany(null);
        setLoading(false);
        return;
      }

      setCompany(data);

      const { data: reviewData, error: reviewError } = await supabase
        .from("reviews")
        .select(
          "id, user_id, rating, title, body, created_at, owner_reply, owner_reply_at"
        )
        .eq("company_id", data.id)
        .eq("status", "published")
        .order("created_at", { ascending: false });

      if (reviewError) {
        setError(reviewError.message);
        setLoading(false);
        return;
      }

      const loadedReviews = reviewData || [];
      setReviews(loadedReviews);

      const userIds = [
        ...new Set(loadedReviews.map((review) => review.user_id)),
      ];

      if (userIds.length > 0) {
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("id", userIds);

        if (profileError) {
          setError(profileError.message);
          setLoading(false);
          return;
        }

        setReviewers(profileData || []);
      }

      setLoading(false);
    }

    loadCompany();
  }, [slug]);

  if (loading) {
    return (
      <main className="page">
        <div className="wrap">Loading company...</div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="page">
        <div className="wrap">Error: {error}</div>
      </main>
    );
  }

  if (!company) {
    return (
      <main className="page">
        <div className="wrap">Company not found.</div>
      </main>
    );
  }

  function reviewerName(userId: string) {
    return (
      reviewers.find((reviewer) => reviewer.id === userId)?.full_name ||
      "Verified account"
    );
  }

  return (
    <main className="page">
      <div className="wrap">
        <Link className="link" href="/companies">
          ← All companies
        </Link>

        <div className="company-hero" style={{ marginTop: 28 }}>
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
              <h1>{company.name}</h1>
              <div className="muted">{company.category}</div>
              <div className="muted">{company.country}</div>
            </div>
          </div>
        </div>

        <section style={{ maxWidth: 760, marginTop: 28 }}>
          <h2>About {company.name}</h2>

          <p className="muted">
            {company.description || "Company profile"}
          </p>

          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              margin: "25px 0",
            }}
          >
            <Link
              className="btn btn-primary"
              href={`/write-review?company=${company.slug}`}
            >
              Write a review
            </Link>

            <Link className="btn btn-outline" href="/business">
              Business? Claim this profile
            </Link>
          </div>

          <div
            className="company-hero"
            style={{ padding: 20, marginBottom: 20 }}
          >
            <h2>Overall Rating</h2>

            <div style={{ fontSize: 32, fontWeight: "bold" }}>
              {reviews.length > 0 ? averageRating.toFixed(1) : "0.0"} / 5
            </div>

            <div style={{ fontSize: 24, color: "#f59e0b" }}>
              {"★".repeat(Math.round(averageRating))}
              {"☆".repeat(5 - Math.round(averageRating))}
            </div>

            <p className="muted">
              Based on {reviews.length} customer{" "}
              {reviews.length === 1 ? "review" : "reviews"}
            </p>

            <div style={{ marginTop: 20 }}>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = reviews.filter(
                  (review) => review.rating === star
                ).length;

                const percentage =
                  reviews.length > 0
                    ? (count / reviews.length) * 100
                    : 0;

                return (
                  <div
                    key={star}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ width: 40 }}>{star} ★</span>

                    <div
                      style={{
                        flex: 1,
                        height: 10,
                        background: "#e5e7eb",
                        borderRadius: 10,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${percentage}%`,
                          height: "100%",
                          background: "#f59e0b",
                          borderRadius: 10,
                        }}
                      />
                    </div>

                    <span style={{ width: 30 }}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <h2>Customer reviews ({reviews.length})</h2>

          {reviews.length === 0 ? (
            <div className="empty">
              No customer reviews have been published yet.
            </div>
          ) : (
            reviews.map((review) => (
              <article
                key={review.id}
                className="company-hero"
                style={{ marginBottom: 20, padding: 20 }}
              >
                <p>
                  <strong>Reviewer:</strong>{" "}
                  {reviewerName(review.user_id)}
                </p>

                <p>
                  <strong>Rating:</strong>{" "}
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)} ({review.rating}/5)
                </p>

                <h3>{review.title}</h3>
                <p>{review.body}</p>

                {review.owner_reply && (
                  <div
                    style={{
                      marginTop: 16,
                      padding: 12,
                      background: "#f5f5f5",
                      borderRadius: 8,
                    }}
                  >
                    <strong>Business owner response</strong>
                    <p>{review.owner_reply}</p>

                    {review.owner_reply_at && (
                      <p className="muted">
                        {new Date(
                          review.owner_reply_at
                        ).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                )}

                <p className="muted">
                  {new Date(review.created_at).toLocaleDateString()}
                </p>
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
}
