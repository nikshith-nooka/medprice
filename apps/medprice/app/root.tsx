import { useEffect } from "react";
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import type { Route } from "./+types/root";
import { Shell } from "./blister";
import "./app.css";

// Preload the body and heading fonts so text paints in them first time.
export const links = () => [
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "manifest", href: "/manifest.webmanifest" },
  { rel: "apple-touch-icon", href: "/icons/icon-192.png" },
  {
    rel: "preload",
    href: "/fonts/schibsted-grotesk-latin-400-normal.woff2",
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  },
  {
    rel: "preload",
    href: "/fonts/big-shoulders-display-latin-800-normal.woff2",
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="flex min-h-dvh flex-col">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  useEffect(() => {
    // Offline use (public/sw.js). In development the worker caches nothing.
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(console.error);
  }, []);
  return <Outlet />;
}

export function meta({ error }: Route.MetaArgs): Route.MetaDescriptors {
  return error ? [{ title: "Page not found · MedPrice" }] : [];
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <Shell>
      <h1 className="oops">
        {missing ? "There’s no page here" : "This page didn’t load"}
      </h1>
      <p className="mt-4">
        <Link to="/">Search by the composition on your strip</Link>.
      </p>
    </Shell>
  );
}
