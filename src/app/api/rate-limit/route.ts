import { NextResponse } from "next/server";
import { getAllRateLimits } from "@/lib/rate-limiter";

export async function GET() {
  return NextResponse.json({ limits: getAllRateLimits() });
}
