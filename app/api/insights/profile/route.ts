import { NextRequest, NextResponse } from "next/server";
import { signedFetch } from "@/lib/aws-sigv4";

const BASE_URL = process.env.INSIGHTS_BASE_URL ?? "https://api.demo.developers.insights.com";

export type ColourScores = {
  coolBlue?: number;
  earthGreen?: number;
  sunshineYellow?: number;
  fieryRed?: number;
};

export type InsightsProfileResponse = {
  colourScores?: ColourScores;
  [key: string]: unknown;
};

function normalizeColourScores(profile: Record<string, unknown> | undefined): ColourScores {
  if (!profile || typeof profile !== "object") return {};

  // v2 API: colourDynamics.colourScores.conscious has coolBlueEnergy, earthGreenEnergy, etc. (0–6 scale)
  const dynamics = profile.colourDynamics as Record<string, unknown> | undefined;
  const scores = dynamics?.colourScores as Record<string, Record<string, string>> | undefined;
  const conscious = scores?.conscious;
  if (conscious && typeof conscious === "object") {
    const from6 = (v: unknown): number => {
      const n = typeof v === "number" ? v : parseFloat(String(v));
      return Math.round((Number.isFinite(n) ? n / 6 : 0) * 100);
    };
    return {
      coolBlue: from6(conscious.coolBlueEnergy ?? conscious.coolBlue),
      earthGreen: from6(conscious.earthGreenEnergy ?? conscious.earthGreen),
      sunshineYellow: from6(conscious.sunshineYellowEnergy ?? conscious.sunshineYellow),
      fieryRed: from6(conscious.fieryRedEnergy ?? conscious.fieryRed),
    };
  }

  // Fallback: flat colourScores (v1 or alternate shape)
  const raw = (profile.colourScores as Record<string, unknown>) ?? profile;
  const get = (keys: string[]): number | undefined => {
    for (const k of keys) {
      const v = raw[k];
      if (typeof v === "number") return v;
      if (typeof v === "string") return parseFloat(v);
    }
    return undefined;
  };
  return {
    coolBlue: get(["coolBlue", "Cool Blue", "cool_blue"]),
    earthGreen: get(["earthGreen", "Earth Green", "earth_green"]),
    sunshineYellow: get(["sunshineYellow", "Sunshine Yellow", "sunshine_yellow"]),
    fieryRed: get(["fieryRed", "Fiery Red", "fiery_red"]),
  };
}

const DEFAULT_ORGANISATION = process.env.INSIGHTS_ORGANISATION_ID ?? "48ab61f1-5f7b-4afb-82d7-3e0e5ec2b406";

export async function GET(request: NextRequest) {
  const email = request.nextUrl.searchParams.get("email")?.trim();
  if (!email) {
    return NextResponse.json(
      { error: "Missing or empty query parameter: email" },
      { status: 400 }
    );
  }
  const organisation = request.nextUrl.searchParams.get("organisation")?.trim() || DEFAULT_ORGANISATION;

  // Build path: organisation is required; add learners when looking up by email
  const params = new URLSearchParams({ organisation, learners: email });
  const path = `/v2/profiles/latest?${params.toString()}`;

  let res: Response;
  try {
    res = await signedFetch("GET", path);
  } catch (err) {
    console.error("Insights API request failed:", err);
    return NextResponse.json(
      { error: "Failed to reach Insights API", details: String(err) },
      { status: 502 }
    );
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const status = res.status;
    const message = data?.message ?? data?.error ?? data?.msg ?? (typeof data === "string" ? data : "Failed to fetch profile");
    const isNotFound = status === 404 || /not found|no profile/i.test(String(message));
    return NextResponse.json(
      {
        error: message,
        noProfile: isNotFound,
        details: data,
        apiStatus: res.status,
      },
      { status }
    );
  }

  // API returns { response: [ { learner: { email }, ...profile } ] }
  const list = Array.isArray(data?.response) ? data.response : Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : Array.isArray(data?.profiles) ? data.profiles : [];
  let profile: InsightsProfileResponse | undefined;
  if (email?.trim()) {
    const lower = email.trim().toLowerCase();
    profile = list.find((p: { learner?: { email?: string } }) => String(p?.learner?.email ?? "").toLowerCase() === lower) as InsightsProfileResponse | undefined;
    if (!profile) profile = list[0] as InsightsProfileResponse;
  } else {
    profile = list[0] as InsightsProfileResponse;
  }

  if (!profile) {
    return NextResponse.json(
      { error: "No profile found for this email", noProfile: true },
      { status: 404 }
    );
  }

  const colourScores = normalizeColourScores(profile as Record<string, unknown>);

  return NextResponse.json({
    email: email.trim(),
    colourScores,
    raw: profile,
  });
}
