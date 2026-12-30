import { NextResponse } from "next/server";
import { storage } from "@/lib/storage";

/** Tells the browser which upload path to use. No secrets are exposed. */
export async function GET() {
  return NextResponse.json({ mode: storage.kind });
}
