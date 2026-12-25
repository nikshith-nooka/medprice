import { useEffect, useRef } from "react";
import {
  Form,
  Link,
  useNavigate,
  useNavigation,
  useSubmit,
} from "react-router";
import { cx } from "@civic/ui";
import { Shell, Strip, StripArt } from "../blister";
import { LIST, MAX_QUERY } from "../lib/format";
import { search } from "../lib/medicines.server";
import type { Route } from "./+types/home";

export function loader({ request }: Route.LoaderArgs) {
  const q = new URL(request.url).searchParams.get("q");
  return { q, result: search(q), fallback: null };
}

// With no connection, or when the Worker fails, search the copy of the list in
// the browser. Also runs on hydration: offline, the service worker serves the
// saved "/" for any "/?q=…", and that page's data is for another query.
export async function clientLoader({
  request,
  serverLoader,
}: Route.ClientLoaderArgs) {
  const q = new URL(request.url).searchParams.get("q");
  // fetch rejects with a TypeError when there is no network; a Worker error
  // (non-OK response) comes back as some other error.
  let fallback: "offline" | "server" = "offline";
  try {
    const data = await serverLoader();
    if (data.q === q) return data;
  } catch (e) {
    if (navigator.onLine && !(e instanceof TypeError)) fallback = "server";
  }
  const offline = await import("../lib/offline");
  return { q, result: offline.search(q), fallback };
}
clientLoader.hydrate = true as const;

const DESCRIPTION =
  "Type the composition printed on your medicine strip to find the Jan Aushadhi generic with the same salts and strength.";

export function meta({ data }: Route.MetaArgs): Route.MetaDescriptors {
  const q = data?.q?.trim();
  const title = q
    ? `${q}: Jan Aushadhi generics · MedPrice`
    : "MedPrice: find the generic for your strip";
  return [
    { title },
    { name: "description", content: DESCRIPTION },
    { property: "og:title", content: title },
    { property: "og:description", content: DESCRIPTION },
    { property: "og:type", content: "website" },
    ...(q ? [{ name: "robots", content: "noindex" }] : []),
  ];
}

const EXAMPLES = ["Paracetamol 650 mg", "Metformin 500 mg", "Amlodipine 5 mg"];

export default function Home({ loaderData }: Route.ComponentProps) {
  const { q, result, fallback } = loaderData;
  const submit = useSubmit();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(undefined);

  // Back/forward: show the query the page is showing.
  useEffect(() => {
    if (input.current && document.activeElement !== input.current) {
      input.current.value = q ?? "";
    }
  }, [q]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const invalid = result.kind === "empty" || result.kind === "no-salt";
  const status =
    result.kind === "results"
      ? `${result.count} ${result.count === 1 ? "medicine" : "medicines"} in the list for “${q?.trim()}”.`
      : result.kind === "brand"
        ? result.message
        : result.kind === "empty"
          ? "Type the composition printed on your strip, like “Paracetamol 500 mg”."
          : result.kind === "no-salt"
            ? "Add the medicine name as well: a strength or form on its own could be any medicine."
            : "";

  return (
    <Shell>
      <div className={cx("home", result.kind === "none" && "home--idle")}>
        <div>
          <Form
            method="get"
            role="search"
            className="search"
            onChange={(e) => {
              const form = e.currentTarget;
              const value = new FormData(form).get("q")?.toString().trim();
              clearTimeout(timer.current);
              timer.current = window.setTimeout(() => {
                if (value)
                  submit(form, { replace: true, preventScrollReset: true });
                else navigate("/", { replace: true, preventScrollReset: true });
              }, 250);
            }}
          >
            <h1>
              <label htmlFor="q">What’s printed on your strip?</label>
            </h1>
            <p id="q-hint" className="search__hint">
              Type the composition from the back of the strip, not the brand
              name. We’ll find the Jan Aushadhi generic with the same salts.
            </p>
            <div className="search__row">
              <input
                ref={input}
                id="q"
                name="q"
                type="search"
                defaultValue={q ?? ""}
                maxLength={MAX_QUERY}
                autoComplete="off"
                spellCheck={false}
                placeholder="Salt and strength"
                aria-describedby={invalid ? "q-hint q-status" : "q-hint"}
                aria-invalid={invalid || undefined}
              />
              <button type="submit" className="ui-button ui-button--primary">
                Find generic
              </button>
            </div>
          </Form>

          <p
            id="q-status"
            role="status"
            className={result.kind === "results" ? "summary" : "notice"}
          >
            {status}
          </p>
          {fallback && (
            <p className="notice">
              {fallback === "offline"
                ? "You’re offline. This search used the copy of the list saved on this phone"
                : "The server didn’t answer, so these results come from the copy on your phone"}{" "}
              (list till {LIST.till}).
            </p>
          )}

          {result.kind === "none" && (
            <div className="examples">
              <p id="try">Try one of these</p>
              <ul aria-labelledby="try">
                {EXAMPLES.map((e) => (
                  <li key={e}>
                    <Link to={`/?q=${encodeURIComponent(e)}`}>{e}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        {result.kind === "none" && <StripArt />}
      </div>

      {result.kind === "results" && (
        <div
          className="results"
          aria-busy={navigation.state === "loading" || undefined}
        >
          {result.read.length > 0 && (
            <p className="summary">
              Read{" "}
              {result.read.map((r, i) => (
                <span key={r.typed}>
                  {i > 0 && ", "}“{r.typed}” as {r.read}
                </span>
              ))}
              .
            </p>
          )}
          {result.groups.map((g) => (
            <Strip key={g.salts} title={g.salts} pockets={g.pockets} />
          ))}
          {result.related.length > 0 && (
            <section aria-labelledby="related" className="related">
              <h2 id="related">Combinations with other salts too</h2>
              <p>
                These hold what you typed plus something else. Check the full
                composition before you choose one.
              </p>
              {result.related.map((g) => (
                <Strip
                  key={g.salts}
                  title={g.salts}
                  pockets={g.pockets}
                  headingLevel={3}
                />
              ))}
            </section>
          )}
        </div>
      )}
    </Shell>
  );
}
