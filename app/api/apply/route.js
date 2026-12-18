import { NextResponse } from "next/server";
import { requireUser, sendEmail, escapeHtml, RESUME_BUCKET } from "@/lib/server";
import { getRole, INDIAN_STATES } from "@/lib/roles";

export const runtime = "nodejs";

const MAX_BYTES = 4 * 1024 * 1024;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clean(v, max = 500) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export async function POST(request) {
  try {
    const auth = await requireUser(request);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const db = auth.db;
    const form = await request.formData();

    // Spam honeypot – pretend success so bots don't retry
    if (clean(form.get("company_website"))) return NextResponse.json({ ok: true });

    const role = getRole(clean(form.get("role")));
    if (!role) return NextResponse.json({ error: "Please choose a valid role." }, { status: 400 });

    const app = {
      role: role.id,
      full_name: clean(form.get("full_name"), 120),
      email: auth.user.email.toLowerCase(), // always the verified Google email
      phone: clean(form.get("phone"), 20),
      college: clean(form.get("college"), 160),
      year_of_study: clean(form.get("year_of_study"), 40),
      apartment_no: clean(form.get("apartment_no"), 40),
      apartment_name: clean(form.get("apartment_name"), 120),
      road: clean(form.get("road"), 160),
      landmark: clean(form.get("landmark"), 160),
      city: clean(form.get("city"), 80),
      district: clean(form.get("district"), 80),
      state: clean(form.get("state"), 80),
      linkedin: clean(form.get("linkedin"), 300) || null,
      start_date: clean(form.get("start_date"), 10) || null,
      duration: clean(form.get("duration"), 40),
      hours_per_week: clean(form.get("hours_per_week"), 40),
      why_saslab: clean(form.get("why_saslab"), 2000),
    };

    const missing = ["full_name", "email", "phone", "college", "year_of_study", "apartment_no", "apartment_name", "road", "landmark", "city", "district", "state", "start_date", "duration", "hours_per_week", "why_saslab"]
      .filter((k) => !app[k]);
    if (missing.length) return NextResponse.json({ error: "Please fill in all required fields." }, { status: 400 });
    if (!INDIAN_STATES.includes(app.state)) return NextResponse.json({ error: "Please select a valid state." }, { status: 400 });
    if (!EMAIL_RE.test(app.email)) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
    if (form.get("consent") !== "yes") return NextResponse.json({ error: "Please accept the data consent." }, { status: 400 });

    const extra = {};
    for (const f of role.fields) {
      const v = clean(form.get(`extra_${f.name}`), 2000);
      if (f.required && !v) return NextResponse.json({ error: `Please fill in: ${f.label}` }, { status: 400 });
      if (v) extra[f.name] = v;
    }

    const file = form.get("resume");
    if (!file || typeof file === "string" || !file.size) return NextResponse.json({ error: "Please attach your resume." }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ error: "Resume must be smaller than 4 MB." }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer());
    // Check it is really a PDF (starts with %PDF)
    if (bytes.subarray(0, 4).toString() !== "%PDF") return NextResponse.json({ error: "Resume must be a PDF file." }, { status: 400 });

    // One application per role per Google account
    const dup = await db.from("applications").select("id").eq("user_id", auth.user.id).eq("role", role.id).limit(1);
    if (dup.data?.length) return NextResponse.json({ error: `You have already applied for ${role.title}.` }, { status: 409 });

    const path = `${role.id}/${Date.now()}-${crypto.randomUUID()}.pdf`;
    const up = await db.storage.from(RESUME_BUCKET).upload(path, bytes, { contentType: "application/pdf", upsert: false });
    if (up.error) {
      console.error(up.error);
      return NextResponse.json({ error: "Could not upload resume. Please try again." }, { status: 500 });
    }

    const ins = await db.from("applications").insert({ ...app, extra, resume_path: path, user_id: auth.user.id });
    if (ins.error) {
      console.error(ins.error);
      await db.storage.from(RESUME_BUCKET).remove([path]);
      if (ins.error.code === "23505") return NextResponse.json({ error: `You have already applied for ${role.title}.` }, { status: 409 });
      return NextResponse.json({ error: "Could not save application. Please try again." }, { status: 500 });
    }

    await sendEmail({
      to: app.email,
      subject: `We received your application – ${role.title} Intern at SASLab`,
      html: `<p>Hi ${escapeHtml(app.full_name)},</p>
             <p>Thank you for applying for the <b>${escapeHtml(role.title)}</b> internship at SASLab. Our team will review your application and get back to you by email.</p>
             <p>Best regards,<br/>SASLab Team</p>`,
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
