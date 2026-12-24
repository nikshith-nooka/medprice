import { createRequestHandler } from "react-router";

declare module "react-router" {
  export interface AppLoadContext {
    cloudflare: { env: Env; ctx: ExecutionContext };
    /** CSP nonce for this response's inline scripts. */
    nonce: string;
  }
}

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export function securityHeaders(nonce: string, dev = false): HeadersInit {
  return {
    "Content-Security-Policy": [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}'`,
      // Vite's dev server injects CSS through <style> tags and talks over a websocket.
      dev ? "style-src 'self' 'unsafe-inline'" : "style-src 'self'",
      dev ? "connect-src 'self' ws:" : "connect-src 'self'",
      "img-src 'self' data:",
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy":
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  };
}

export default {
  async fetch(request, env, ctx) {
    const nonce = btoa(
      String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
    );
    const response = await requestHandler(request, {
      cloudflare: { env, ctx },
      nonce,
    });
    const headers = new Headers(response.headers);
    for (const [k, v] of Object.entries(
      securityHeaders(nonce, import.meta.env.DEV),
    )) {
      headers.set(k, v);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
} satisfies ExportedHandler<Env>;
