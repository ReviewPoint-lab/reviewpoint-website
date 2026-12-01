
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

type Customer = {
  user_id: string;
  full_name: string | null;
  email: string | null;
  created_at: string;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
};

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

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);

  async function loadCustomers() {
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

    const { data: customerData, error: customerError } =
      await supabase.rpc("admin_get_customers");

    if (customerError) {
      setError(customerError.message);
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

    setCustomers((customerData || []) as Customer[]);
    setReviews((reviewData || []) as Review[]);
    setCompanies((companyData || []) as Company[]);
    setLoading(false);
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  const filteredCustomers = customers.filter((customer) => {
    const query = search.trim().toLowerCase();

    return (
      !query ||
      (customer.full_name || "").toLowerCase().includes(query) ||
      (customer.email || "").toLowerCase().includes(query)
    );
  });

  function companyName(id: string) {
    return companies.find((company) => company.id === id)?.name || "Unknown company";
  }

  if (loading) {
    return (
      <main className="page">
        <div className="wrap">Loading customers...</div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="wrap">
        <h1>Customer Management</h1>

        <p className="sub">
          View registered ReviewPoint customer accounts.
        </p>

        <p>
          <Link className="link" href="/admin">
            Back to Admin Dashboard
          </Link>
        </p>

        {error && <div className="notice">{error}</div>}

        {!error && (
          <>
            <h2 style={{ marginTop: 25 }}>
              Registered customers ({filteredCustomers.length})
            </h2>

            <label htmlFor="customer-search">
              Search customers by name or email
            </label>

            <input
              id="customer-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Enter a name or email..."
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
              onClick={loadCustomers}
              style={{ marginBottom: 20 }}
            >
              Refresh customers
            </button>

            {filteredCustomers.length === 0 ? (
              <p>No customers match your search.</p>
            ) : (
              filteredCustomers.map((customer) => {
                const customerReviews = reviews.filter(
                  (review) => review.user_id === customer.user_id
                );

                const isSelected = selectedCustomer === customer.user_id;

                return (
                  <article
                    key={customer.user_id}
                    className="company-hero"
                    style={{ marginBottom: 20, padding: 20 }}
                  >
                    <h3>
                      {customer.full_name || "Name not provided"}
                    </h3>

                    <p>
                      <strong>Email:</strong>{" "}
                      {customer.email || "Unavailable"}
                    </p>

                    <p>
                      <strong>Email verification:</strong>{" "}
                      {customer.email_confirmed_at
                        ? "Verified"
                        : "Not verified"}
                    </p>

                    <p>
                      <strong>Registered:</strong>{" "}
                      {new Date(customer.created_at).toLocaleString()}
                    </p>

                    <p>
                      <strong>Last sign-in:</strong>{" "}
                      {customer.last_sign_in_at
                        ? new Date(customer.last_sign_in_at).toLocaleString()
                        : "Never signed in"}
                    </p>

                    <p>
                      <strong>Total reviews:</strong> {customerReviews.length}
                    </p>

                    <button
                      className="btn btn-primary"
                      onClick={() =>
                        setSelectedCustomer(
                          isSelected ? null : customer.user_id
                        )
                      }
                    >
                      {isSelected ? "Hide Details" : "View Details"}
                    </button>

                    {isSelected && (
                      <div style={{ marginTop: 20 }}>
                        <h3>Customer Review History</h3>

                        {customerReviews.length === 0 ? (
                          <p>This customer has not submitted any reviews.</p>
                        ) : (
                          customerReviews.map((review) => (
                            <div
                              key={review.id}
                              style={{
                                borderTop: "1px solid #ddd",
                                padding: "15px 0",
                              }}
                            >
                              <h4>{companyName(review.company_id)}</h4>

                              <p>
                                <strong>Rating:</strong> {review.rating}/5
                              </p>

                              <p>
                                <strong>Title:</strong> {review.title}
                              </p>

                              <p>{review.body}</p>

                              <p>
                                <strong>Status:</strong> {review.status}
                              </p>

                              <p className="muted">
                                Submitted:{" "}
                                {new Date(review.created_at).toLocaleString()}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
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
