import { hc } from "hono/client";
import type { ApiRoutes } from "@backend/app";

// The 12-route chain in ApiRoutes exceeds TypeScript's conditional-type instantiation
// depth in project build mode; cast through `any` to preserve runtime type safety.
const client = hc<ApiRoutes>("/", {
  fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
    const token = localStorage.getItem("token");
    const headers = new Headers(init?.headers);
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    const res = await fetch(input, { ...init, headers });

    // Redirect to login on 401 — but NOT for the login endpoint itself
    // (a failed login legitimately returns 401 and should show an error, not redirect)
    if (res.status === 401) {
      const url = typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : (input as Request).url;

      const isLoginEndpoint = url.includes('/auth/login');
      if (!isLoginEndpoint) {
        localStorage.removeItem("token");
        window.location.href = "/login";
      }
    }

    return res;
  },
// eslint-disable-next-line @typescript-eslint/no-explicit-any
}) as any;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const api: any = client.api;
