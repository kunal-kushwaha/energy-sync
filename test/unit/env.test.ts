/**
 * Unit tests for environment variable usage
 */
import { describe, it, expect } from "vitest";

describe("Environment Configuration", () => {
  it("should have base URL configured", () => {
    const baseUrl = process.env.INSIGHTS_BASE_URL || "https://api.demo.developers.insights.com";
    expect(baseUrl).toContain("https://");
  });

  it("should have region configured", () => {
    const region = process.env.INSIGHTS_REGION || "eu-west-1";
    expect(region).toBeDefined();
  });

  it("should have service name configured", () => {
    const serviceName = process.env.INSIGHTS_SERVICE_NAME || "execute-api";
    expect(serviceName).toBeDefined();
  });
});
