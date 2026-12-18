import "./globals.css";
import Link from "next/link";

export const metadata = {
  title: "SASLab Careers – Internships",
  description: "Apply for internships at SASLab: Full Stack, Social Media, Graphic Design, Marketing and Data Analytics.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <nav className="nav">
          <div className="nav-inner">
            <Link href="/" className="logo">SAS<span>Lab</span> Careers</Link>
            <Link href="/apply" className="btn btn-sm">Apply now</Link>
          </div>
        </nav>
        {children}
        <footer className="footer">© {new Date().getFullYear()} SASLab · All rights reserved</footer>
      </body>
    </html>
  );
}
