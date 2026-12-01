
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

type Report = {
  id: string;
  review_id: string;
  reporter_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
};

type Review = {
  id: string;
  company_id: string;
  rating: number;
  title: string;
  body: string;
  status: string;
};

type Company = {
  id: string;
  name: string;
};

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReports() {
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

    const { data: reportData, error: reportError } =
      await supabase
        .from("review_reports")
        .select("*")
        .order("created_at", { ascending: false });

    if (reportError) {
      setError(reportError.message);
      setLoading(false);
      return;
    }

    const reportList = (reportData || []) as Report[];
    setReports(reportList);

    const reviewIds = [...new Set(reportList.map((r) => r.review_id))];

    if (reviewIds.length === 0) {
      setReviews([]);
      setCompanies([]);
      setLoading(false);
      return;
    }

    const { data: reviewData, error: reviewError } =
      await supabase
        .from("reviews")
        .select("id, company_id, rating, title, body, status")
        .in("id", reviewIds);

    if (reviewError) {
      setError(reviewError.message);
      setLoading(false);
      return;
    }

    const reviewList = (reviewData || []) as Review[];
    setReviews(reviewList);

    const companyIds = [
      ...new Set(reviewList.map((r) => r.company_id)),
    ];

    if (companyIds.length > 0) {
      const { data: companyData, error: companyError } =
        await supabase
          .from("companies")
          .select("id, name")
          .in("id", companyIds);

      if (companyError) {
        setError(companyError.message);
        setLoading(false);
        return;
      }

      setCompanies((companyData || []) as Company[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadReports();
  }, []);

    async function updateReportStatus(id: string, status: string) {
    setError("");

    const supabase = createClient();

    const { data: admin, error: adminError } =
      await supabase.rpc("is_admin");

    if (adminError || !admin) {
      setError("Administrator access required.");
      return;
    }

    const { error: updateError } = await supabase
      .from("review_reports")
      .update({ status })
      .eq("id", id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    await loadReports();
  }

  function getReview(id: string) {
    return reviews.find((review) => review.id === id);
  }

  function getCompanyName(id: string) {
    return companies.find((company) => company.id === id)?.name
      || "Unknown company";
  }

  if (loading) {
    return (
      <main className="page">
        <div className="wrap">Loading reports...</div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="wrap">
        <h1>Review Reports</h1>

        <p className="sub">
          View and investigate customer reports about reviews.
        </p>

        <p>
          <Link className="link" href="/admin">
            Back to Admin Dashboard
          </Link>
        </p>

        {error && <div className="notice">{error}</div>}

        {!error && (
          <>
            <h2>Customer Reports ({reports.length})</h2>

            <button
              className="btn btn-outline"
              onClick={loadReports}
              style={{ marginBottom: 20 }}
            >
              Refresh Reports
            </button>

            {reports.length === 0 ? (
              <p>No customer reports have been submitted yet.</p>
            ) : (
              reports.map((report) => {
                const review = getReview(report.review_id);

                return (
                  <article
                    key={report.id}
                    className="company-hero"
                    style={{
                      marginBottom: 20,
                      padding: 20,
                    }}
                  >
                    <h3>Report Details</h3>

                    <p>
                      <strong>Reason:</strong> {report.reason}
                    </p>

                    <p>
                      <strong>Additional details:</strong>{" "}
                      {report.details || "No additional details"}
                    </p>

                    <p>
                      <strong>Report status:</strong> {report.status}
                    </p>

                    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 15 }}>
  {report.status === "open" && (
    <button
      className="btn btn-primary"
      onClick={() => updateReportStatus(report.id, "investigating")}
    >
      Investigate
    </button>
  )}

  {(report.status === "open" || report.status === "investigating") && (
    <>
      <button
        className="btn btn-primary"
        onClick={() => updateReportStatus(report.id, "actioned")}
      >
        Mark as Actioned
      </button>

      <button
        className="btn btn-outline"
        onClick={() => updateReportStatus(report.id, "dismissed")}
      >
        Dismiss Report
      </button>
    </>
  )}
</div>

                    <p>
                      <strong>Submitted:</strong>{" "}
                      {new Date(report.created_at).toLocaleString()}
                    </p>

                    <p>
                      <strong>Reporter ID:</strong> {report.reporter_id}
                    </p>

                    <hr />

                    <h3>Reported Review</h3>

                    {!review ? (
                      <p>
                        The reported review could not be found.
                      </p>
                    ) : (
                      <>
                        <p>
                          <strong>Company:</strong>{" "}
                          {getCompanyName(review.company_id)}
                        </p>

                        <p>
                          <strong>Rating:</strong> {review.rating}/5
                        </p>

                        <p>
                          <strong>Review title:</strong> {review.title}
                        </p>

                        <p>{review.body}</p>

                        <p>
                          <strong>Review status:</strong> {review.status}
                        </p>
                      </>
                    )}
                  </article>
                );
              })
            )}
          </>
        )}
      </div>
    </main>
  );
}
