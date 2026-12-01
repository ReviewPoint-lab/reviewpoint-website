
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

type Company = {
  id: string;
  name: string;
};

export default function Business() {
  const supabase = createClient();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [email, setEmail] = useState("");
  const [relationship, setRelationship] = useState("");
  const [verificationDetails, setVerificationDetails] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadCompanies() {
      const { data, error } = await supabase
        .from("companies")
        .select("id, name")
        .order("name");

      if (error) {
        setMessage("Could not load companies. Please try again.");
        return;
      }

      setCompanies(data || []);
    }

    loadCompanies();
  }, []);

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const { data: authData } = await supabase.auth.getUser();

    if (!authData.user) {
      setMessage("Please log in before submitting a business claim.");
      setLoading(false);
      return;
    }

    const { error } = await supabase
      .from("business_claims")
      .insert({
        company_id: companyId,
        user_id: authData.user.id,
        business_email: email,
        relationship,
        verification_details: verificationDetails,
      });

    if (error) {
      setMessage("Claim submission failed: " + error.message);
    } else {
      setMessage("Success! Your business claim has been submitted for admin review.");
      setCompanyId("");
      setEmail("");
      setRelationship("");
      setVerificationDetails("");
    }

    setLoading(false);
  }

  return (
    <main className="page">
      <div className="wrap" style={{ maxWidth: 800 }}>
        <span className="pill">For businesses</span>

        <h1>Take ownership of your business profile</h1>

        <p className="sub">
          Submit a request to claim your business profile on ReviewPoint.
          Our team will review your request.
        </p>

        <form className="form" onSubmit={claim} style={{ margin: "25px 0" }}>
          <h2>Request a profile claim</h2>

          <div className="field">
            <label>Select your business</label>
            <select
              required
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
            >
              <option value="">Choose a business</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>Work email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>

          <div className="field">
            <label>Your relationship with the business</label>
            <select
              required
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
            >
              <option value="">Choose your role</option>
              <option value="Owner">Owner</option>
              <option value="Director">Director</option>
              <option value="Employee">Employee</option>
              <option value="Authorized representative">Authorized representative</option>
            </select>
          </div>

          <div className="field">
            <label>Verification details</label>
            <textarea
              required
              value={verificationDetails}
              onChange={(e) => setVerificationDetails(e.target.value)}
              placeholder="Explain how you can prove you represent this business."
              rows={5}
            />
          </div>

          <button
            className="btn btn-primary"
            style={{ width: "100%" }}
            disabled={loading}
          >
            {loading ? "Submitting..." : "Submit claim request"}
          </button>

          {message && <p className="notice">{message}</p>}

          <p className="muted" style={{ fontSize: 12 }}>
            Claims are subject to administrator verification and approval.
          </p>
        </form>

        <p>
          Need an account? <Link href="/signup">Create one here</Link>.
        </p>
      </div>
    </main>
  );
}
