import Link from "next/link";
import { ROLES } from "@/lib/roles";

export default function Home() {
  return (
    <main className="container">
      <section className="hero">
        <h1>Intern with SASLab</h1>
        <p>
          Work on real projects, learn from the team, and grow your skills. We are hiring
          interns across development, design, marketing and data.
        </p>
        <a href="#roles" className="btn">See open roles</a>
      </section>

      <section id="roles">
        <h2>Open internship roles</h2>
        <div className="grid">
          {ROLES.map((r) => (
            <div className="card" key={r.id}>
              <h3>{r.title}</h3>
              <p>{r.blurb}</p>
              <Link className="btn btn-outline" href={`/apply?role=${r.id}`}>Apply for this role</Link>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
