import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import "./app.css";

// Preload the body font so text paints in it first time.
export const links = () => [
  {
    rel: "preload",
    href: "/fonts/schibsted-grotesk-latin-400-normal.woff2",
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
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
