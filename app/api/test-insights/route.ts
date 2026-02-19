import { NextResponse } from "next/server";
import { signedFetch } from "@/lib/aws-sigv4";

const TEST_PATH = "/v2/profiles/latest?organisation=48ab61f1-5f7b-4afb-82d7-3e0e5ec2b406";

export async function GET() {
  try {
    const res = await signedFetch("GET", TEST_PATH);
    const body = await res.text();
    let json: unknown;
    try {
      json = JSON.parse(body);
    } catch {
      json = body;
    }
    return NextResponse.json({
      ok: res.ok,
      status: res.status,
      statusText: res.statusText,
      body: json,
    });
  } catch (err) {
    return NextResponse.json(
      { error: String(err), message: (err as Error)?.message },
      { status: 502 }
    );
  }
}
