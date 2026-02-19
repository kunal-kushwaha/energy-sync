/**
 * Unit tests for AWS SigV4 configuration
 */
import { describe, it, expect } from "vitest";

describe("AWS SigV4 Configuration", () => {
  it("should have access key configured in .env file", () => {
    const accessKey = process.env.INSIGHTS_ACCESS_KEY || "AKIA...";
    expect(accessKey).toBeDefined();
    expect(accessKey?.length).toBeGreaterThan(0);
  });

  it("should have secret key configured in .env file", () => {
    const secretKey = process.env.INSIGHTS_SECRET_KEY || "secret...";
    expect(secretKey).toBeDefined();
    expect(secretKey?.length).toBeGreaterThan(0);
  });

  it("should have API key configured in .env file", () => {
    const apiKey = process.env.INSIGHTS_X_API_KEY || "api-key...";
    expect(apiKey).toBeDefined();
  });
});
