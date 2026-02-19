import { NextRequest, NextResponse } from "next/server";
import { signedFetch } from "@/lib/aws-sigv4";

const BASE_URL = process.env.INSIGHTS_BASE_URL ?? "https://api.demo.developers.insights.com";

export async function POST(request: NextRequest) {
  let body: { email?: string; name?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const email = body.email ?? request.nextUrl.searchParams.get("email");
  if (!email?.trim()) {
    return NextResponse.json(
      { error: "Missing email. Provide JSON body { email } or query param ?email=" },
      { status: 400 }
    );
  }

  const payload = {
    email: email.trim(),
    ...(body.name && { name: body.name }),
  };

  const path = "/v2/evaluators";
  let res: Response;
  try {
    res = await signedFetch("POST", path, JSON.stringify(payload));
  } catch (err) {
    console.error("Insights Evaluators API request failed:", err);
    return NextResponse.json(
      { error: "Failed to create evaluator", details: String(err) },
      { status: 502 }
    );
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    return NextResponse.json(
      { error: data?.message ?? "Failed to create evaluator", details: data },
      { status: res.status }
    );
  }

  const evaluatorUrl =
    data.evaluatorUrl ?? data.url ?? data.evaluator_url ?? data.link ?? data.redirectUrl;
  return NextResponse.json({
    email: email.trim(),
    evaluatorUrl: evaluatorUrl ?? null,
    message: evaluatorUrl
      ? "Share this link with the recipient to complete their Insights profile."
      : "Evaluator created. Check the API response for the evaluator URL.",
    raw: data,
  });
}
