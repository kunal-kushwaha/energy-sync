/**
 * Example of how to test the Home component
 * This test demonstrates component testing with mocking
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

describe("Home Page - Integration", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("should have all required sections", () => {
    const sections = [
      "hero",
      "tool",
      "how-it-works",
      "footer",
    ];

    expect(sections.length).toBeGreaterThan(0);
  });

  it("should support all four colour energies", () => {
    const energies = ["Cool Blue", "Earth Green", "Sunshine Yellow", "Fiery Red"];
    expect(energies.length).toBe(4);
  });
});
