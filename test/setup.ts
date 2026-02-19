import { afterAll, afterEach, beforeAll, expect } from "vitest";
import * as matchers from "@testing-library/jest-dom/matchers";
import { cleanup } from "@testing-library/react";
import { JSDOM } from "jsdom";

expect.extend(matchers);

beforeAll(() => {
  const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
    url: "http://localhost",
    pretendToBeVisual: true,
    storageQuota: 10000000,
  });
  (global as any).window = dom.window;
  (global as any).document = dom.window.document;
  (global as any).navigator = dom.window.navigator;
  (global as any).HTMLElement = dom.window.HTMLElement;
  (global as any).SVGElement = dom.window.SVGElement;
  (global as any).Range = dom.window.Range;
  (global as any).XMLHttpRequest = dom.window.XMLHttpRequest;
  (global as any).Image = dom.window.Image;
});

afterEach(() => {
  cleanup();
});

afterAll(() => {
  delete (global as any).window;
  delete (global as any).document;
});
