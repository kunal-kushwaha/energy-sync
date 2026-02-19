import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import type { ColourScores } from "@/app/api/insights/profile/route";

// Prefer Fireworks AI if key is set; otherwise use OpenAI
const FIREWORKS_API_KEY = process.env.FIREWORKS_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const FIREWORKS_MODEL = process.env.FIREWORKS_MODEL ?? "accounts/fireworks/models/deepseek-v3p1";

const llmClient =
  FIREWORKS_API_KEY
    ? new OpenAI({ apiKey: FIREWORKS_API_KEY, baseURL: "https://api.fireworks.ai/inference/v1" })
    : OPENAI_API_KEY
      ? new OpenAI({ apiKey: OPENAI_API_KEY })
      : null;

const llmModel = FIREWORKS_API_KEY ? FIREWORKS_MODEL : "gpt-4o-mini";

function buildColourSummary(scores: ColourScores): string {
  const parts: string[] = [];
  if (scores.coolBlue != null) parts.push(`Cool Blue: ${scores.coolBlue}%`);
  if (scores.earthGreen != null) parts.push(`Earth Green: ${scores.earthGreen}%`);
  if (scores.sunshineYellow != null) parts.push(`Sunshine Yellow: ${scores.sunshineYellow}%`);
  if (scores.fieryRed != null) parts.push(`Fiery Red: ${scores.fieryRed}%`);
  return parts.length ? parts.join(", ") : "No colour scores available.";
}

function buildPrompt(draftText: string, colourSummary: string): string {
  return `You are an expert in the Insights Discovery model (four colours: Cool Blue, Earth Green, Sunshine Yellow, Fiery Red). Your task is to "energy audit" a professional email draft against the recipient's personality profile.

Recipient's Insights colour scores (target energy): ${colourSummary}

Draft email to analyze:
---
${draftText}
---

Perform the following and respond with valid JSON only (no markdown, no code fence):

1. "humanSummary": A short paragraph (2-4 sentences) in plain language for the sender: what energy the draft has, how it fits (or doesn't) the recipient's style, and the main takeaway. Friendly and actionable.

2. "whatWorks": An array of 1-4 short bullet points (strings) describing what in the draft already works well for this recipient. Example: "Clear structure helps them process information."

3. "whatToImprove": An array of 1-4 short bullet points (strings) describing what to adjust for better fit. Example: "Add a brief personal note—they value connection."

4. "draftEnergy": Score the current draft's tone as percentages for each colour (coolBlue, earthGreen, sunshineYellow, fieryRed). Each 0-100, sum can be 100 or represent relative emphasis.

5. "clashingSentences": An array of objects: { "sentence": "exact sentence from draft", "reason": "brief reason why it may clash with recipient's style" }. Include only sentences that might clash with the recipient's dominant colour(s).

6. "colorCorrectedVersions": An array of exactly 3 alternative versions of the full email, rewritten to better match the recipient's profile. Each should offer a different tone adjustment (e.g., one warmer, one more direct, one more balanced). Each object: { "title": "short label e.g. Warmer & Empathetic", "body": "full rewritten email text" }.

Respond with a single JSON object with keys: humanSummary, whatWorks, whatToImprove, draftEnergy, clashingSentences, colorCorrectedVersions.`;
}

export type AuditResult = {
  humanSummary?: string;
  whatWorks?: string[];
  whatToImprove?: string[];
  draftEnergy: { coolBlue: number; earthGreen: number; sunshineYellow: number; fieryRed: number };
  clashingSentences: { sentence: string; reason: string }[];
  colorCorrectedVersions: { title: string; body: string }[];
};

export async function POST(request: NextRequest) {
  let body: {
    draftText?: string;
    recipientEmail?: string;
    colourScores?: ColourScores;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const draftText = typeof body.draftText === "string" ? body.draftText.trim() : "";
  if (!draftText) {
    return NextResponse.json({ error: "Missing draftText" }, { status: 400 });
  }

  let colourScores: ColourScores = body.colourScores ?? {};
  if (
    !colourScores.coolBlue &&
    !colourScores.earthGreen &&
    !colourScores.sunshineYellow &&
    !colourScores.fieryRed &&
    body.recipientEmail
  ) {
    const base = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin;
    const profileRes = await fetch(
      `${base}/api/insights/profile?email=${encodeURIComponent(body.recipientEmail)}`
    );
    if (profileRes.ok) {
      const profileData = await profileRes.json();
      colourScores = profileData.colourScores ?? {};
    }
  }

  const colourSummary = buildColourSummary(colourScores);

  if (!llmClient) {
    return NextResponse.json(
      { error: "No LLM configured. Set FIREWORKS_API_KEY or OPENAI_API_KEY in .env" },
      { status: 503 }
    );
  }

  const prompt = buildPrompt(draftText, colourSummary);
  let content: string;
  try {
    const completion = await llmClient.chat.completions.create({
      model: llmModel,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.5,
      max_tokens: 4096,
    });
    content = completion.choices[0]?.message?.content ?? "";
  } catch (err: unknown) {
    const e = err as { message?: string; status?: number; error?: { message?: string; code?: string } };
    const details = e?.message ?? e?.error?.message ?? String(err);
    const status = typeof e?.status === "number" ? e.status : 502;
    console.error("LLM request failed:", err);
    return NextResponse.json(
      { error: "LLM request failed", details },
      { status: status >= 400 && status < 600 ? status : 502 }
    );
  }

  const cleaned = content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  let parsed: AuditResult;
  try {
    parsed = JSON.parse(cleaned) as AuditResult;
  } catch {
    return NextResponse.json(
      { error: "LLM returned invalid JSON", raw: content },
      { status: 502 }
    );
  }

  if (!parsed.draftEnergy) parsed.draftEnergy = { coolBlue: 0, earthGreen: 0, sunshineYellow: 0, fieryRed: 0 };
  if (!Array.isArray(parsed.clashingSentences)) parsed.clashingSentences = [];
  if (!Array.isArray(parsed.colorCorrectedVersions)) parsed.colorCorrectedVersions = [];
  if (!Array.isArray(parsed.whatWorks)) parsed.whatWorks = [];
  if (!Array.isArray(parsed.whatToImprove)) parsed.whatToImprove = [];

  return NextResponse.json({
    humanSummary: typeof parsed.humanSummary === "string" ? parsed.humanSummary : undefined,
    whatWorks: parsed.whatWorks,
    whatToImprove: parsed.whatToImprove,
    draftEnergy: parsed.draftEnergy,
    clashingSentences: parsed.clashingSentences,
    colorCorrectedVersions: parsed.colorCorrectedVersions.slice(0, 3),
  });
}
