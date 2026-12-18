"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ROLES, getRole, INDIAN_STATES } from "@/lib/roles";
import { supabaseBrowser, signInWithGoogle } from "@/lib/supabaseBrowser";

function GoogleButton({ onClick, children }) {
  return (
    <button type="button" className="btn btn-google" onClick={onClick}>
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
      {children}
    </button>
  );
}

const MAX_MB = 4;

function Field({ label, required, hint, children }) {
  return (
    <div className="field">
      <label>
        {label} {required && <span className="req">*</span>}
      </label>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export default function ApplyForm({ initialRole }) {
  const router = useRouter();
  const [role, setRole] = useState(getRole(initialRole) ? initialRole : "");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const roleDef = getRole(role);
  const [session, setSession] = useState(undefined); // undefined = still checking

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const user = session?.user;
  const googleName = user?.user_metadata?.full_name || user?.user_metadata?.name || "";

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    const form = e.currentTarget;
    const data = new FormData(form);

    const file = data.get("resume");
    if (!file || !file.size) return setError("Please attach your resume (PDF).");
    if (file.type !== "application/pdf") return setError("Resume must be a PDF file.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Resume must be smaller than ${MAX_MB} MB.`);

    setSending(true);
    try {
      const { data: fresh } = await supabaseBrowser().auth.getSession();
      if (!fresh.session) throw new Error("Your sign-in expired. Please sign in with Google again.");
      const res = await fetch("/api/apply", {
        method: "POST",
        body: data,
        headers: { Authorization: `Bearer ${fresh.session.access_token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Something went wrong. Please try again.");
      router.push("/thank-you");
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  }

  if (session === undefined) return <p>Loading…</p>;

  if (!session) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 32, marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>Sign in to apply</h2>
        <p>Sign in with your Google account to start your application. Your name and email will be filled in for you.</p>
        <GoogleButton onClick={() => signInWithGoogle(`/apply${role ? `?role=${role}` : ""}`)}>Continue with Google</GoogleButton>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate={false}>
      <div className="signed-in">
        <span>Signed in as <b>{user.email}</b></span>
        <button type="button" className="linklike" onClick={() => supabaseBrowser().auth.signOut()}>Use a different account</button>
      </div>
      {/* Honeypot: bots fill this, humans never see it */}
      <input className="hp" type="text" name="company_website" tabIndex={-1} autoComplete="off" />

      <div className="section">
        <h2>1. Role</h2>
        <Field label="Which role are you applying for?" required>
          <select name="role" required value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">Select a role…</option>
            {ROLES.map((r) => (
              <option key={r.id} value={r.id}>{r.title}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="section">
        <h2>2. About you</h2>
        <div className="row">
          <Field label="Full name" required><input name="full_name" required maxLength={120} defaultValue={googleName} /></Field>
          <Field label="Email" required hint="From your Google account"><input name="email" type="email" value={user.email} readOnly /></Field>
        </div>
        <div className="row">
          <Field label="Phone (with country code)" required><input name="phone" type="tel" required maxLength={20} placeholder="+91 98765 43210" /></Field>
          <Field label="LinkedIn profile"><input name="linkedin" type="url" placeholder="https://linkedin.com/in/…" /></Field>
        </div>
        <div className="row">
          <Field label="College / University" required><input name="college" required maxLength={160} /></Field>
          <Field label="Year of study" required>
            <select name="year_of_study" required defaultValue="">
              <option value="">Select…</option>
              <option>1st year</option><option>2nd year</option><option>3rd year</option>
              <option>4th year</option><option>Post-graduate</option><option>Graduated</option>
            </select>
          </Field>
        </div>
      </div>

      <div className="section">
        <h2>3. Address</h2>
        <div className="row">
          <Field label="Apartment / House no." required><input name="apartment_no" required maxLength={40} placeholder="e.g. Flat 302" /></Field>
          <Field label="Apartment / Building name" required><input name="apartment_name" required maxLength={120} placeholder="e.g. Green Valley Apartments" /></Field>
        </div>
        <div className="row">
          <Field label="Road / Street" required><input name="road" required maxLength={160} placeholder="e.g. MG Road" /></Field>
          <Field label="Landmark" required><input name="landmark" required maxLength={160} placeholder="e.g. Near City Mall" /></Field>
        </div>
        <div className="row">
          <Field label="City" required><input name="city" required maxLength={80} /></Field>
          <Field label="District" required><input name="district" required maxLength={80} /></Field>
        </div>
        <Field label="State" required>
          <select name="state" required defaultValue="">
            <option value="">Select state…</option>
            {INDIAN_STATES.map((st) => <option key={st}>{st}</option>)}
          </select>
        </Field>
      </div>

      {roleDef && (
        <div className="section">
          <h2>4. {roleDef.title} questions</h2>
          {roleDef.fields.map((f) => (
            <Field key={f.name} label={f.label} required={f.required}>
              {f.type === "textarea" ? (
                <textarea name={`extra_${f.name}`} required={f.required} maxLength={2000} />
              ) : (
                <input name={`extra_${f.name}`} type={f.type} required={f.required} maxLength={500} placeholder={f.type === "url" ? "https://…" : ""} />
              )}
            </Field>
          ))}
        </div>
      )}

      <div className="section">
        <h2>{roleDef ? "5" : "4"}. Availability</h2>
        <div className="row">
          <Field label="Earliest start date" required><input name="start_date" type="date" required /></Field>
          <Field label="Internship duration" required>
            <select name="duration" required defaultValue="">
              <option value="">Select…</option>
              <option>1 month</option><option>2 months</option><option>3 months</option><option>6 months</option>
            </select>
          </Field>
        </div>
        <Field label="Hours per week you can give" required>
          <select name="hours_per_week" required defaultValue="">
            <option value="">Select…</option>
            <option>Less than 10</option><option>10–20</option><option>20–30</option><option>Full time (40)</option>
          </select>
        </Field>
        <Field label="Why do you want to intern at SASLab?" required>
          <textarea name="why_saslab" required maxLength={2000} />
        </Field>
      </div>

      <div className="section">
        <h2>{roleDef ? "6" : "5"}. Resume</h2>
        <Field label="Upload your resume" required hint={`PDF only, max ${MAX_MB} MB`}>
          <input name="resume" type="file" accept="application/pdf" required />
        </Field>
        <label className="check">
          <input type="checkbox" name="consent" value="yes" required />
          <span>I agree that SASLab may store my details and resume for hiring purposes. <span className="req">*</span></span>
        </label>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div style={{ marginTop: 24 }}>
        <button className="btn" type="submit" disabled={sending}>
          {sending ? "Submitting…" : "Submit application"}
        </button>
      </div>
    </form>
  );
}
