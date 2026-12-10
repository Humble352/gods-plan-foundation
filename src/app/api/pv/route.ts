import { NextResponse } from "next/server";
import { createServiceClient, isServiceConfigured } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  if (!isServiceConfigured()) return new NextResponse(null, { status: 204 });
  try {
    const { path } = (await request.json()) as { path?: unknown };
    if (typeof path !== "string" || !/^\/[a-z0-9\-/]{0,150}$/i.test(path) || path.startsWith("/admin")) {
      return new NextResponse(null, { status: 204 });
    }
    if (!(await rateLimit("pv", 120, 60))) return new NextResponse(null, { status: 204 });
    await createServiceClient().rpc("increment_page_view", { p_path: path });
  } catch {
    // analytics must never break the site
  }
  return new NextResponse(null, { status: 204 });
}
