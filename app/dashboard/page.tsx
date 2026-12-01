
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";

type Review = {
  id: string;
  company_id: string;
  user_id: string;
  rating: number;
  title: string;
  body: string;
  status: string;
  created_at: string;
};

type Company = {
  id: string;
  name: string;
};

export default function Dashboard() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        window.location.href = "/login";
        return;
      }

      setEmail(data.user.email || "");
      setFullName(
        data.user.user_metadata?.full_name || "Customer"
      );

      const [mine, published] = await Promise.all([
        supabase
          .from("reviews")
          .select("id, company_id, user_id, rating, title, body, status, created_at")
          .eq("user_id", data.user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("reviews")
          .select("id, company_id, user_id, rating, title, body, status, created_at")
          .eq("status", "published")
          .order("created_at", { ascending: false })
      ]);

      if (mine.error || published.error) {
        setError("Could not load reviews. Please refresh the page.");
        setLoading(false);
        return;
      }

      const myData = (mine.data || []) as Review[];
      const publishedData = (published.data || []) as Review[];

      setMyReviews(myData);
      setAllReviews(publishedData);

      const companyIds = Array.from(
        new Set(
          [...myData, ...publishedData].map(
            (review) => review.company_id
          )
        )
      );

      if (companyIds.length > 0) {
        const { data: companyData } = await supabase
          .from("companies")
          .select("id, name")
          .in("id", companyIds);

        setCompanies((companyData || []) as Company[]);
      }

      setLoading(false);
    }

    loadDashboard();
  }, []);

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  function companyName(id: string) {
    return companies.find((company) => company.id === id)?.name
      || "Company";
  }

  const filteredReviews = allReviews.filter((review) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      review.title.toLowerCase().includes(search) ||
      companyName(review.company_id).toLowerCase().includes(search);

    const matchesRating =
      ratingFilter === "all" ||
      review.rating === Number(ratingFilter);

    return matchesSearch && matchesRating;
  });

  function ReviewCard({ review }: { review: Review }) {
    return (
      <div className="card" style={{ marginBottom: 16 }}>
        <h3>{review.title}</h3>

        <p><strong>{companyName(review.company_id)}</strong></p>

        <p>
          {"⭐".repeat(Math.max(0, Math.min(5, review.rating)))}
          {" "}({review.rating}/5)
        </p>

        <p>{review.body}</p>

        <p>
          <strong>Status: </strong>
          {review.status.charAt(0).toUpperCase() +
            review.status.slice(1)}
        </p>

        <p className="muted">
          {new Date(review.created_at).toLocaleDateString()}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <main className="page">
        <p>Loading your dashboard...</p>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="wrap">
        <h1>Welcome to ReviewPoint!</h1>
        <p className="sub">Your account dashboard</p>

        <div className="card">
          <h2>Welcome back, {fullName}!</h2>
          <p>You are signed in with:</p>
          <p><strong>{email}</strong></p>
        </div>

        <div className="grid" style={{ marginTop: 24 }}>
          <Link className="card" href="/companies">
            <h3>Explore Companies</h3>
            <p>Discover businesses and customer experiences.</p>
          </Link>

          <Link className="card" href="/write-review">
            <h3>Write a Review</h3>
            <p>Share your experience with others.</p>
          </Link>

          <Link className="card" href="/categories">
            <h3>Browse Categories</h3>
            <p>Explore different business categories.</p>
          </Link>
        </div>

        {error && <p className="notice">{error}</p>}

        <section style={{ marginTop: 35 }}>
          <h2>My Reviews ({myReviews.length})</h2>
          <p className="sub">
            All the reviews you have submitted and their approval status.
          </p>

          {myReviews.length === 0 ? (
            <p>You haven't submitted any reviews yet.</p>
          ) : (
            myReviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))
          )}
        </section>

        <section style={{ marginTop: 35 }}>
          <h2>All Customer Reviews ({allReviews.length})</h2>
          <p className="sub">
            Read published reviews from customers across ReviewPoint.
          </p>

          <div className="field">
            <label>Search company or review title</label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search reviews..."
            />
          </div>

          <div className="field">
            <label>Filter by star rating</label>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
            >
              <option value="all">All ratings</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>
          </div>

          <p className="sub">
            Showing {filteredReviews.length} reviews
          </p>

          {filteredReviews.length === 0 ? (
            <p>No reviews match your search.</p>
          ) : (
            filteredReviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))
          )}
        </section>

        <button
          className="btn btn-primary"
          style={{ marginTop: 24 }}
          onClick={signOut}
        >
          Sign Out
        </button>
      </div>
    </main>
  );
}
