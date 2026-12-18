import Link from "next/link";

export default function ThankYou() {
  return (
    <main className="container narrow" style={{ textAlign: "center", paddingTop: 80 }}>
      <h1>Application received 🎉</h1>
      <p style={{ color: "var(--muted)", fontSize: 18 }}>
        Thank you for applying to SASLab. Our team will review your application and contact
        you by email if you are shortlisted.
      </p>
      <Link href="/" className="btn">Back to home</Link>
    </main>
  );
}
