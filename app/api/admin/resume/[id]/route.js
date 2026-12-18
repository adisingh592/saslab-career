import { NextResponse } from "next/server";
import { requireAdmin, RESUME_BUCKET } from "@/lib/server";

// GET /api/admin/resume/:id -> short-lived signed link to the private PDF
export async function GET(request, { params }) {
  const auth = await requireAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { data: app, error } = await auth.db.from("applications").select("resume_path, full_name").eq("id", params.id).single();
  if (error || !app) return NextResponse.json({ error: "Application not found" }, { status: 404 });

  const fileName = `${app.full_name.replace(/[^a-zA-Z0-9 _-]/g, "").trim() || "resume"} - Resume.pdf`;
  const { data, error: sErr } = await auth.db.storage
    .from(RESUME_BUCKET)
    .createSignedUrl(app.resume_path, 120, { download: fileName });
  if (sErr) return NextResponse.json({ error: sErr.message }, { status: 500 });

  // Also a view-only link (opens in the browser)
  const { data: view } = await auth.db.storage.from(RESUME_BUCKET).createSignedUrl(app.resume_path, 120);
  return NextResponse.json({ download: data.signedUrl, view: view?.signedUrl });
}
