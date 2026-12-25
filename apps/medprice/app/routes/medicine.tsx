import { Button, Toast, cx } from "@civic/ui";
import { useState, useSyncExternalStore } from "react";
import {
  data,
  isRouteErrorResponse,
  Link,
  useLocation,
  useNavigation,
  useRouteError,
} from "react-router";
import { Shell, Strip } from "../blister";
import {
  LIST,
  formLabel,
  saltName,
  saltsLabel,
  strengthLabel,
} from "../lib/format";
import { medicine } from "../lib/medicines.server";
import type { Route } from "./+types/medicine";

export function loader({ params }: Route.LoaderArgs) {
  const m = medicine(params.drugCode);
  if (!m) throw data(null, { status: 404 });
  return m;
}

// With no connection, read the medicine from the copy of the list in the browser.
export async function clientLoader({
  params,
  serverLoader,
}: Route.ClientLoaderArgs) {
  try {
    return await serverLoader();
  } catch (e) {
    if (isRouteErrorResponse(e)) throw e; // a real 404
    const offline = await import("../lib/offline");
    const m = offline.medicine(params.drugCode);
    if (!m) throw data(null, { status: 404 });
    return m;
  }
}

export function meta({ data, params }: Route.MetaArgs): Route.MetaDescriptors {
  if (!data) {
    return [
      { title: `No medicine with drug code ${params.drugCode} · MedPrice` },
      { name: "robots", content: "noindex" },
    ];
  }
  const title = `${data.medicine.generic_name} · MedPrice`;
  const description = `Jan Aushadhi drug code ${data.medicine.drug_code}: ${saltsLabel(data.composition)}${data.medicine.unit_size ? `, pack of ${data.medicine.unit_size}` : ""}. From the government list of generic medicines.`;
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: data.medicine.generic_name },
    { property: "og:description", content: description },
    { property: "og:type", content: "article" },
  ];
}

const noop = () => () => {};

/** Web Share where the phone has it; otherwise copies the link. */
function Share({ title }: { title: string }) {
  // True once hydrated: without JavaScript there is no button to press.
  const ready = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [said, setSaid] = useState("");
  return (
    <div className="min-h-11">
      {ready && (
        <Button
          onClick={async () => {
            const url = location.href;
            if (navigator.share) {
              try {
                await navigator.share({ title, url });
              } catch {
                // Closed the share sheet: nothing to say.
              }
              return;
            }
            try {
              await navigator.clipboard.writeText(url);
              setSaid("Link copied.");
            } catch {
              setSaid(`Copy this link: ${url}`);
            }
          }}
        >
          Share this medicine
        </Button>
      )}
      <Toast>{said}</Toast>
    </div>
  );
}

export default function Medicine({ loaderData }: Route.ComponentProps) {
  const { medicine: m, composition: c, others } = loaderData;
  const { pathname } = useLocation();
  const next = useNavigation().location?.pathname;
  // Hand the pocket name to the next medicine when moving between strengths.
  const leaving = next && next !== pathname && next.startsWith("/m/");
  const salts = saltsLabel(c);
  const contains =
    c.form === "tablet" || c.form === "capsule"
      ? `Each ${c.form} contains`
      : "Composition";

  return (
    <Shell>
      <p className="back">
        <Link
          to={`/?q=${encodeURIComponent(c.salts.map((s) => s.name).join(" "))}`}
          viewTransition
        >
          All medicines with {salts}
        </Link>
      </p>
      <div className="medicine">
        <article className={cx("card", !leaving && "card--named")}>
          <h1 className="card__name">{m.generic_name}</h1>
          <h2 className="card__contains">{contains}</h2>
          <dl className="print">
            {c.salts.map((s) => (
              <div key={s.key + s.name}>
                <dt>{saltName(s.name)}</dt>
                <dd>{s.strength ? strengthLabel(s.strength) : "—"}</dd>
              </div>
            ))}
          </dl>
          <dl className="facts">
            {formLabel(c) && (
              <div>
                <dt>Form</dt>
                <dd>{formLabel(c)}</dd>
              </div>
            )}
            {m.unit_size && (
              <div>
                <dt>Pack</dt>
                <dd>{m.unit_size}</dd>
              </div>
            )}
            <div>
              <dt>Drug code</dt>
              <dd>{m.drug_code}</dd>
            </div>
          </dl>
          <p className="card__note">
            Salts and strengths are read from the generic name in the list.
          </p>
        </article>

        <aside className="side">
          <p className="price-note">
            Prices aren’t shown: the price list needs permission from PMBI
            before we can publish it.
          </p>
          <p>
            From the PIB list of Jan Aushadhi generic medicines, list till{" "}
            {LIST.till}.{" "}
            <a href={LIST.url} rel="noopener">
              Source PDF
            </a>
          </p>
          <Share title={m.generic_name} />
        </aside>
      </div>

      <section className="others" aria-labelledby="others">
        <h2 id="others">Same medicine, other strengths</h2>
        {others.length ? (
          <Strip
            title={salts}
            pockets={others}
            headingLevel={3}
            backTarget={false}
          />
        ) : (
          <p>The list has no other strength or form of this medicine.</p>
        )}
      </section>
    </Shell>
  );
}

export function ErrorBoundary({ params }: Route.ErrorBoundaryProps) {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <Shell>
      <h1 className="text-3xl">
        {missing
          ? `No medicine with drug code ${params.drugCode}`
          : "This medicine page didn’t load"}
      </h1>
      <p className="mt-4">
        {missing
          ? "The code may be mistyped, or the medicine isn’t in the government list. "
          : "Try again in a moment. "}
        <Link to="/">Search by the composition on your strip</Link>.
      </p>
    </Shell>
  );
}
