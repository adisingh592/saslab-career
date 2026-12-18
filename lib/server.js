// Server-only helpers. Never import this file into a "use client" component.
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

export function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are missing.");
  return createClient(url, key, { auth: { persistSession: false } });
}

export const RESUME_BUCKET = "resumes";

// Returns the signed-in Google user from the Bearer token, or an error.
export async function requireUser(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return { error: "Please sign in with Google to apply.", status: 401 };
  const db = adminDb();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user?.email) return { error: "Your sign-in expired. Please sign in again.", status: 401 };
  return { user: data.user, db };
}

// Checks the Bearer token from the admin dashboard and that the email is an allowed admin.
export async function requireAdmin(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return { error: "Not logged in", status: 401 };

  const db = adminDb();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return { error: "Session expired, please log in again", status: 401 };

  const allowed = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const email = (data.user.email || "").toLowerCase();
  if (!allowed.includes(email)) return { error: "This account is not an admin", status: 403 };

  return { user: data.user, db };
}

// Sends an email if RESEND_API_KEY is set; otherwise does nothing.
export async function sendEmail({ to, subject, html }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  try {
    const resend = new Resend(key);
    await resend.emails.send({
      from: process.env.EMAIL_FROM || "SASLab Careers <onboarding@resend.dev>",
      to,
      subject,
      html,
    });
  } catch (e) {
    console.error("Email failed:", e);
  }
}

export function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
