import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server";

export const dynamic = "force-dynamic";

// GET /api/admin/applications?role=&status=&q=
export async function GET(request) {
  const auth = await requireAdmin(request);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const role = searchParams.get("role");
  const status = searchParams.get("status");
  const q = (searchParams.get("q") || "").trim().replace(/[%,()]/g, "");

  let query = auth.db.from("applications").select("*").order("created_at", { ascending: false }).limit(1000);
  if (role) query = query.eq("role", role);
  if (status) query = query.eq("status", status);
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,college.ilike.%${q}%`);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ applications: data });
}
