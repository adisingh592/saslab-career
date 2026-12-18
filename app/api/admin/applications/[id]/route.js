import { NextResponse } from "next/server";
import { requireAdmin, sendEmail, escapeHtml } from "@/lib/server";
import { STATUSES, getRole } from "@/lib/roles";

const STATUS_EMAILS = {
  Shortlisted: (name, role) => ({
    subject: `You've been shortlisted – ${role} Intern at SASLab`,
    body: `Great news! Your application for the <b>${role}</b> internship has been shortlisted. We will contact you soon with next steps.`,
  }),
  Interview: (name, role) => ({
    subject: `Interview invitation – ${role} Intern at SASLab`,
    body: `We would like to invite you to an interview for the <b>${role}</b> internship. Our team will email you the date and time shortly.`,
  }),
  Selected: (name, role) => ({
    subject: `Congratulations! – ${role} Intern at SASLab`,
    body: `Congratulations! You have been selected for the <b>${role}</b> internship at SASLab. We will share onboarding details soon.`,
  }),
  Rejected: (name, role) => ({
    subject: `Your application – ${role} Intern at SASLab`,
    body: `Thank you for your interest in the <b>${role}</b> internship. After careful review, we will not be moving forward at this time. We encourage you to apply again in the future.`,
  }),
};

// PATCH /api/admin/applications/:id  { status?, notes?, notify? }
export async function PATCH(request, { params }) {
  const auth = await requireAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await request.json().catch(() => ({}));
  const update = {};
  if (body.status !== undefined) {
    if (!STATUSES.includes(body.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    update.status = body.status;
  }
  if (body.notes !== undefined) update.notes = String(body.notes).slice(0, 5000);
  if (!Object.keys(update).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  const { data, error } = await auth.db.from("applications").update(update).eq("id", params.id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let emailed = false;
  if (body.notify && update.status && STATUS_EMAILS[update.status]) {
    const roleTitle = getRole(data.role)?.title || data.role;
    const t = STATUS_EMAILS[update.status](data.full_name, escapeHtml(roleTitle));
    await sendEmail({
      to: data.email,
      subject: t.subject,
      html: `<p>Hi ${escapeHtml(data.full_name)},</p><p>${t.body}</p><p>Best regards,<br/>SASLab Team</p>`,
    });
    emailed = !!process.env.RESEND_API_KEY;
  }

  return NextResponse.json({ application: data, emailed });
}
