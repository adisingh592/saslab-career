import ApplyForm from "./ApplyForm";

export const metadata = { title: "Apply – SASLab Careers" };

export default function ApplyPage({ searchParams }) {
  return (
    <main className="container narrow">
      <h1>Internship application</h1>
      <p style={{ color: "var(--muted)" }}>Fields marked <span className="req">*</span> are required. It takes about 5 minutes.</p>
      <ApplyForm initialRole={searchParams?.role || ""} />
    </main>
  );
}
