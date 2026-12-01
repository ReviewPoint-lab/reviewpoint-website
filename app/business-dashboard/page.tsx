
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";

type Company = {
  id: string;
  name: string;
  slug: string;
  category: string;
  website: string | null;
  country: string | null;
  description: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  logo_url: string | null;
};

type Review = {
  id: string;
  company_id: string;
  rating: number;
  title: string;
  body: string;
  created_at: string;
  owner_reply: string | null;
  owner_reply_at: string | null;
};

export default function BusinessDashboard() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [userId, setUserId] = useState("");
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingId, setUploadingId] = useState("");
  const [replySavingId, setReplySavingId] = useState("");

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [website, setWebsite] = useState("");
  const [country, setCountry] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setMessage("Please sign in to access your business dashboard.");
        setLoading(false);
        return;
      }

      setUserId(user.id);

      const { data: ownedCompanies, error: companyError } = await supabase
        .from("companies")
        .select(
          "id, name, slug, category, website, country, description, phone, email, address, logo_url"
        )
        .eq("owner_id", user.id);

      if (companyError) {
        setMessage("Could not load your businesses: " + companyError.message);
        setLoading(false);
        return;
      }

      const companyList = (ownedCompanies || []) as Company[];
      setCompanies(companyList);

      if (companyList.length > 0) {
        const companyIds = companyList.map((company) => company.id);

        const { data: publishedReviews, error: reviewError } = await supabase
          .from("reviews")
          .select(
            "id, company_id, rating, title, body, created_at, owner_reply, owner_reply_at"
          )
          .in("company_id", companyIds)
          .eq("status", "published")
          .order("created_at", { ascending: false });

        if (reviewError) {
          setMessage(
            "Businesses loaded, but reviews could not load: " +
              reviewError.message
          );
        } else {
          setReviews((publishedReviews || []) as Review[]);
        }
      }

      setLoading(false);
    }

    loadDashboard();
  }, []);

  function startEditing(company: Company) {
    setEditingId(company.id);
    setName(company.name);
    setCategory(company.category);
    setWebsite(company.website || "");
    setCountry(company.country || "");
    setDescription(company.description || "");
    setPhone(company.phone || "");
    setEmail(company.email || "");
    setAddress(company.address || "");
    setMessage("");
  }

  async function saveBusiness(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    const supabase = createClient();

    const { data, error } = await supabase
      .from("companies")
      .update({
        name,
        category,
        website: website || null,
        country: country || null,
        description: description || null,
        phone: phone || null,
        email: email || null,
        address: address || null,
      })
      .eq("id", editingId)
      .eq("owner_id", userId)
      .select(
        "id, name, slug, category, website, country, description, phone, email, address, logo_url"
      )
      .single();

    setSaving(false);

    if (error) {
      setMessage("Could not save changes: " + error.message);
      return;
    }

    setCompanies((current) =>
      current.map((company) =>
        company.id === editingId ? (data as Company) : company
      )
    );

    setEditingId("");
    setMessage("Business information updated successfully!");
  }

  async function uploadBusinessLogo(company: Company, file: File | null) {
  if (!file) return;

  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    setMessage("Please choose a PNG, JPG, or WEBP image.");
    return;
  }

  if (file.size > 2 * 1024 * 1024) {
    setMessage("Logo must be smaller than 2 MB.");
    return;
  }

  setUploadingId(company.id);
  setMessage("");

  const supabase = createClient();
  const extension = file.type === "image/png" ? "png" :
    file.type === "image/webp" ? "webp" : "jpg";

  const filePath = `${company.id}/${Date.now()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("business-logos")
    .upload(filePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    setMessage("Logo upload failed: " + uploadError.message);
    setUploadingId("");
    return;
  }

  const { data } = supabase.storage
    .from("business-logos")
    .getPublicUrl(filePath);

  const { error: updateError } = await supabase
    .from("companies")
    .update({ logo_url: data.publicUrl })
    .eq("id", company.id)
    .eq("owner_id", userId);

  if (updateError) {
    setMessage("Could not save logo: " + updateError.message);
    setUploadingId("");
    return;
  }

  setCompanies((current) =>
    current.map((item) =>
      item.id === company.id
        ? { ...item, logo_url: data.publicUrl }
        : item
    )
  );

  setMessage("Business logo uploaded successfully!");
  setUploadingId("");
}

  async function submitOwnerReply(
    event: React.FormEvent<HTMLFormElement>,
    reviewId: string
  ) {
    event.preventDefault();
    setMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const reply = String(formData.get("owner_reply") || "").trim();

    if (!reply) {
      setMessage("Please write a reply first.");
      return;
    }

    setReplySavingId(reviewId);

    const supabase = createClient();

    const { error } = await supabase.rpc("owner_reply_to_review", {
      p_review_id: reviewId,
      p_reply: reply,
    });

    setReplySavingId("");

    if (error) {
      setMessage("Could not publish reply: " + error.message);
      return;
    }

    setReviews((current) =>
      current.map((review) =>
        review.id === reviewId
          ? {
              ...review,
              owner_reply: reply,
              owner_reply_at: new Date().toISOString(),
            }
          : review
      )
    );

    setMessage("Your reply has been published successfully!");
  }

  const totalReviews = reviews.length;

  const averageRating =
    totalReviews === 0
      ? 0
      : reviews.reduce((sum, review) => sum + review.rating, 0) /
        totalReviews;

  const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length,
  }));

  if (loading) {
    return (
      <main style={{ padding: "30px" }}>
        Loading your business dashboard...
      </main>
    );
  }

  return (
    <main style={{ maxWidth: "900px", margin: "40px auto", padding: "20px" }}>
      <h1>Business Owner Dashboard</h1>
      <p>Manage your business presence on ReviewPoint.</p>

      {message && <p>{message}</p>}

      {companies.length === 0 ? (
        <section>
          <h2>No approved business profiles found</h2>
          <p>
            Once your business profile claim is approved, it will appear here.
          </p>
          <Link href="/business">Request a business profile claim</Link>
        </section>
      ) : (
        <>
          <h2>Your Businesses</h2>

          {companies.map((company) => (
            <section
              key={company.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: "10px",
                padding: "18px",
                marginBottom: "20px",
              }}
            >
              {company.logo_url && (
  <img
    src={company.logo_url}
    alt={`${company.name} logo`}
    style={{
      width: "100px",
      height: "100px",
      objectFit: "contain",
      display: "block",
      marginBottom: "10px",
    }}
  />
)}

<label>
  Upload business logo:
  <input
    type="file"
    accept="image/png,image/jpeg,image/webp"
    disabled={uploadingId === company.id}
    onChange={(event) =>
      uploadBusinessLogo(company, event.target.files?.[0] || null)
    }
  />
</label>

{uploadingId === company.id && <p>Uploading logo...</p>}

<h3>{company.name}</h3>
              <p>Category: {company.category}</p>
              <p>Country: {company.country || "Not provided"}</p>
              <p>Website: {company.website || "Not provided"}</p>
              <p>Phone: {company.phone || "Not provided"}</p>
              <p>Email: {company.email || "Not provided"}</p>
              <p>Address: {company.address || "Not provided"}</p>
              <p>{company.description || "No description provided."}</p>

              <Link href={`/companies/${company.slug}`}>
                View public business profile
              </Link>

              <p>
                <button type="button" onClick={() => startEditing(company)}>
                  Edit Business Information
                </button>
              </p>

              {editingId === company.id && (
                <form onSubmit={saveBusiness}>
                  <h3>Edit Business Information</h3>

                  <p>
                    <label>Business name</label>
                    <br />
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </p>

                  <p>
                    <label>Category</label>
                    <br />
                    <input
                      required
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    />
                  </p>

                  <p>
                    <label>Website</label>
                    <br />
                    <input
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </p>

                  <p>
                    <label>Country</label>
                    <br />
                    <input
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                    />
                  </p>

                  <p>
                    <label>Phone number</label>
                    <br />
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </p>

                  <p>
                    <label>Business email</label>
                    <br />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </p>

                  <p>
                    <label>Business address</label>
                    <br />
                    <input
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </p>

                  <p>
                    <label>Description</label>
                    <br />
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={4}
                    />
                  </p>

                  <button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button type="button" onClick={() => setEditingId("")}>
                    Cancel
                  </button>
                </form>
              )}
            </section>
          ))}

          <section
            style={{
              border: "1px solid #ddd",
              borderRadius: "10px",
              padding: "18px",
              marginBottom: "20px",
            }}
          >
            <h2>Rating Summary</h2>

            <h3>{averageRating.toFixed(1)} / 5 ⭐</h3>

            <p>Total published reviews: {totalReviews}</p>

            {ratingBreakdown.map((item) => (
              <div
                key={item.star}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "10px",
                }}
              >
                <span>{item.star} ⭐</span>

                <div
                  style={{
                    flex: 1,
                    backgroundColor: "#eee",
                    height: "12px",
                    borderRadius: "10px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${
                        totalReviews === 0
                          ? 0
                          : (item.count / totalReviews) * 100
                      }%`,
                      backgroundColor: "#f5a623",
                      height: "100%",
                    }}
                  />
                </div>

                <span>{item.count}</span>
              </div>
            ))}
          </section>

          <h2>Published Customer Reviews</h2>

          {reviews.length === 0 ? (
            <p>No published reviews yet.</p>
          ) : (
            reviews.map((review) => (
              <section
                key={review.id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: "10px",
                  padding: "18px",
                  marginBottom: "20px",
                }}
              >
                <h3>{review.title}</h3>

                <p>{review.rating} ⭐</p>

                <p>{review.body}</p>

                <p>
                  <small>
                    {new Date(review.created_at).toLocaleDateString()}
                  </small>
                </p>

                {review.owner_reply && (
                  <div
                    style={{
                      backgroundColor: "#f5f5f5",
                      padding: "12px",
                      borderRadius: "8px",
                      marginTop: "15px",
                    }}
                  >
                    <strong>Business Owner Reply</strong>
                    <p>{review.owner_reply}</p>
                    {review.owner_reply_at && (
                      <small>
                        {new Date(
                          review.owner_reply_at
                        ).toLocaleDateString()}
                      </small>
                    )}
                  </div>
                )}

                <form
                  onSubmit={(event) =>
                    submitOwnerReply(event, review.id)
                  }
                >
                  <textarea
                    name="owner_reply"
                    placeholder="Write your reply to this customer..."
                    defaultValue={review.owner_reply || ""}
                    required
                    maxLength={2000}
                    rows={4}
                    style={{
                      width: "100%",
                      padding: "10px",
                      marginTop: "10px",
                    }}
                  />

                  <button
                    type="submit"
                    disabled={replySavingId === review.id}
                    style={{ marginTop: "10px" }}
                  >
                    {replySavingId === review.id
                      ? "Publishing..."
                      : review.owner_reply
                        ? "Update Reply"
                        : "Publish Reply"}
                  </button>
                </form>
              </section>
            ))
          )}
        </>
      )}

      <p style={{ marginTop: "30px" }}>
        <Link href="/dashboard">Go to customer dashboard</Link>
      </p>
    </main>
  );
}
