import { createSignedFetcher } from "aws-sigv4-fetch";

const BASE_URL = process.env.INSIGHTS_BASE_URL ?? "https://api.demo.developers.insights.com";
const REGION = process.env.INSIGHTS_REGION ?? "eu-west-1";
const SERVICE = process.env.INSIGHTS_SERVICE ?? process.env.INSIGHTS_SERVICE_NAME ?? "execute-api";
const ACCESS_KEY = process.env.INSIGHTS_ACCESS_KEY_ID ?? process.env.INSIGHTS_ACCESS_KEY;
const SECRET_KEY = process.env.INSIGHTS_SECRET_ACCESS_KEY ?? process.env.INSIGHTS_SECRET_KEY;
const X_API_KEY = process.env.INSIGHTS_X_API_KEY;

const signedFetcher =
  ACCESS_KEY && SECRET_KEY
    ? createSignedFetcher({
        service: SERVICE,
        region: REGION,
        credentials: {
          accessKeyId: ACCESS_KEY,
          secretAccessKey: SECRET_KEY,
        },
      })
    : null;

export function getSignedFetchOptions(
  method: string,
  path: string,
  body?: string
): RequestInit {
  const headers: HeadersInit = {};
  if (X_API_KEY) (headers as Record<string, string>)["x-api-key"] = X_API_KEY;
  if (body && (method === "POST" || method === "PUT" || method === "PATCH")) {
    (headers as Record<string, string>)["Content-Type"] = "application/json";
  }
  return {
    method,
    headers,
    ...(body && (method === "POST" || method === "PUT" || method === "PATCH") ? { body } : {}),
  };
}

export async function signedFetch(
  method: string,
  path: string,
  body?: string
): Promise<Response> {
  const url = path.startsWith("http") ? path : `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const init: RequestInit = getSignedFetchOptions(method, path, body);

  if (signedFetcher) {
    return signedFetcher(url, init);
  }
  return fetch(url, init);
}
