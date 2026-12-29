import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Public process liveness only. Do not expose internal service configuration,
// database status, patient data, credentials, or diagnostic error details.
export function GET() {
  return NextResponse.json(
    { status: "ok", check: "liveness", timestamp: new Date().toISOString() },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
