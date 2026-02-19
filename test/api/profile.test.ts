import { describe, it, expect } from "vitest";

function normalizeColourScores(profile: Record<string, unknown> | undefined): any {
  if (!profile || typeof profile !== "object") return {};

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

describe("Profile API Helpers", () => {
  describe("normalizeColourScores", () => {
    it("should return empty object for undefined profile", () => {
      const result = normalizeColourScores(undefined);
      expect(result).toEqual({});
    });

    it("should normalize v2 colour scores", () => {
      const profile = {
        colourDynamics: {
          colourScores: {
            conscious: {
              coolBlueEnergy: 3,
              earthGreenEnergy: 2,
              sunshineYellowEnergy: 1,
              fieryRedEnergy: 0,
            },
          },
        },
      };

      const result = normalizeColourScores(profile as any);
      expect(result.coolBlue).toBe(50);
      expect(result.earthGreen).toBe(33);
      expect(result.sunshineYellow).toBe(17);
      expect(result.fieryRed).toBe(0);
    });

    it("should handle flat colour scores", () => {
      const profile = {
        colourScores: {
          coolBlue: 50,
          earthGreen: 33,
          sunshineYellow: 17,
          fieryRed: 0,
        },
      };

      const result = normalizeColourScores(profile as any);
      expect(result.coolBlue).toBe(50);
      expect(result.earthGreen).toBe(33);
      expect(result.sunshineYellow).toBe(17);
      expect(result.fieryRed).toBe(0);
    });

    it("should return empty object for invalid input", () => {
      const result = normalizeColourScores({} as any);
      expect(result).toEqual({});
    });
  });
});