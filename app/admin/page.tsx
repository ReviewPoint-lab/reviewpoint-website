
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

type ReviewerEmail = {
  user_id: string;
  email: string | null;
};

type ReviewerProfile = {
  id: string;
  full_name: string | null;
};

type BusinessClaim = {
  id: string;
  company_id: string;
  user_id: string;
  business_email: string;
  relationship: string;
  verification_details: string;
  status: string;
};

export default function AdminDashboard() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [claims, setClaims] = useState<BusinessClaim[]>([]);
  const [reviewerEmails, setReviewerEmails] = useState<Record<string, string>>({});
  const [reviewerNames, setReviewerNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    const supabase = createClient();

    const { data: admin, error: adminError } =
      await supabase.rpc("is_admin");

const { data: sessionData } = await supabase.auth.getSession();

console.log("Logged in user:", sessionData.session?.user.id);
console.log("Admin result:", admin);
console.log("Admin error:", adminError);

    if (adminError) {
  setError("Admin check error: " + adminError.message);
  setLoading(false);
  return;
}

if (!admin) {
  setError("Your account is signed in, but admin access was not confirmed.");
  setLoading(false);
  return;
}

    const { data: reviewData, error: reviewError } = await supabase
      .from("reviews")
      .select("id, company_id, user_id, rating, title, body, status, created_at")
      .order("created_at", { ascending: false });

    if (reviewError) {
      setError(reviewError.message);
      setLoading(false);
      return;
    }

    const { data: companyData, error: companyError } = await supabase
      .from("companies")
      .select("id, name");

    if (companyError) {
      setError(companyError.message);
      setLoading(false);
      return;
    }

    const { data: claimData, error: claimError } = await supabase
      .from("business_claims")
      .select("id, company_id, user_id, business_email, relationship, verification_details, status")
      .order("id", { ascending: false });

    if (claimError) {
      setError("Could not load business claims: " + claimError.message);
      setLoading(false);
      return;
    }

    const { data: emailData, error: emailError } =
      await supabase.rpc("admin_get_reviewer_emails");

    if (emailError) {
      setError("Could not load reviewer emails: " + emailError.message);
      setLoading(false);
      return;
    }

    const emailMap: Record<string, string> = {};
    (emailData as ReviewerEmail[] | null)?.forEach((item) => {
      if (item.email) {
        emailMap[item.user_id] = item.email;
      }
    });

    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name");

    if (profileError) {
      setError("Could not load reviewer names: " + profileError.message);
      setLoading(false);
      return;
    }

    const nameMap: Record<string, string> = {};
    (profileData as ReviewerProfile[] | null)?.forEach((profile) => {
      if (profile.full_name) {
        nameMap[profile.id] = profile.full_name;
      }
    });

    setReviews(reviewData || []);
    setCompanies(companyData || []);
    setClaims(claimData || []);
    setReviewerEmails(emailMap);
    setReviewerNames(nameMap);
    setLoading(false);
  }

  async function updateReview(id: string, status: string) {
    setMessage("");
    setError("");

    const supabase = createClient();

    const { error } = await supabase.rpc(
  "admin_update_review",
  {
    p_claim_id: id,
    p_status: status,
  }
);

    if (error) {
      setError(error.message);
      return;
    }

    setMessage("Review updated successfully.");
    await loadDashboard();
  }

  async function updateClaim(id: string, status: string) {
    setMessage("");
    setError("");

    const supabase = createClient();

    const { error } = await supabase
      .from("business_claims")
      .update({ status })
      .eq("id", id);

    if (error) {
      setError("Could not update business claim: " + error.message);
      return;
    }

    setMessage(
      status === "approved"
        ? "Business claim approved successfully."
        : "Business claim rejected successfully."
    );

    await loadDashboard();
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  function companyName(id: string) {
    return companies.find((company) => company.id === id)?.name || "Unknown company";
  }

  if (loading) {
    return (
      <main className="page">
        <div className="wrap">Loading admin dashboard...</div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="wrap">
        <h1>ReviewPoint Admin Dashboard</h1>
        <p className="sub">
          Manage business claims and approve customer reviews.
        </p>
        <div style={{ marginTop: 20, marginBottom: 25 }}>
  <Link className="btn btn-primary" href="/admin/reports">
    View Review Reports
  </Link>
</div>

        {error && <div className="notice">{error}</div>}
        {message && <div className="notice">{message}</div>}

        {!error && (
          <>
            <h2 style={{ marginTop: 30 }}>
              Business Claims ({claims.length})
            </h2>

            <button
              className="btn btn-outline"
              onClick={loadDashboard}
              style={{ marginBottom: 20 }}
            >
              Refresh dashboard
            </button>

            {claims.length === 0 ? (
              <p>No business claims found.</p>
            ) : (
              claims.map((claim) => (
                <article
                  key={claim.id}
                  className="company-hero"
                  style={{ marginBottom: 20, padding: 20 }}
                >
                  <h3>{companyName(claim.company_id)}</h3>

                  <p>
                    <strong>Business email:</strong> {claim.business_email}
                  </p>

                  <p>
                    <strong>Applicant role:</strong> {claim.relationship}
                  </p>

                  <p>
                    <strong>Verification details:</strong>
                  </p>

                  <p>{claim.verification_details}</p>

                  <p>
                    <strong>Applicant ID:</strong> {claim.user_id}
                  </p>

                  <p>
                    <strong>Status:</strong> {claim.status}
                  </p>

                  {claim.status === "pending" && (
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                      <button
                        className="btn btn-primary"
                        onClick={() => updateClaim(claim.id, "approved")}
                      >
                        Approve Claim
                      </button>

                      <button
                        className="btn btn-outline"
                        onClick={() => updateClaim(claim.id, "rejected")}
                      >
                        Reject Claim
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}

            <h2 style={{ marginTop: 40 }}>
              Customer Reviews ({reviews.length})
            </h2>

            {reviews.length === 0 ? (
              <p>No reviews found.</p>
            ) : (
              reviews.map((review) => (
                <article
                  key={review.id}
                  className="company-hero"
                  style={{ marginBottom: 20, padding: 20 }}
                >
                  <h3>{companyName(review.company_id)}</h3>

                  <p>
                    <strong>Reviewer:</strong>{" "}
                    {reviewerNames[review.user_id] || "Name not provided"}
                  </p>

                  <p>
                    <strong>Reviewer email:</strong>{" "}
                    {reviewerEmails[review.user_id] || "Email unavailable"}
                  </p>

                  <p><strong>Rating:</strong> {review.rating}/5</p>
                  <p><strong>Title:</strong> {review.title}</p>
                  <p>{review.body}</p>
                  <p><strong>Status:</strong> {review.status}</p>
                  <p className="muted">
                    Submitted: {new Date(review.created_at).toLocaleString()}
                  </p>

                  {review.status === "pending" && (
                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                      <button
                        className="btn btn-primary"
                        onClick={() => updateReview(review.id, "published")}
                      >
                        Approve
                      </button>

                      <button
                        className="btn btn-outline"
                        onClick={() => updateReview(review.id, "rejected")}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </>
        )}
      </div>
    </main>
  );
}
