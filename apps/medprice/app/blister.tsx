import { SkipLink, VisuallyHidden, cx } from "@civic/ui";
import type { ReactNode } from "react";
import { Link, useNavigation, useViewTransitionState } from "react-router";
import { LIST, type Pocket } from "./lib/format";

/** Skip link, wordmark and the footer every page carries. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <header className="page pt-5">
        <Link to="/" className="wordmark">
          MedPrice
        </Link>
      </header>
      <main id="main" className="page grow pb-16">
        {children}
      </main>
      <footer className="page footer">
        <p>
          Not an official government site. Not medical advice — ask a pharmacist
          or doctor before changing medicine.
        </p>
        <p>
          Medicines from the PIB list of Jan Aushadhi generic medicines, list
          till {LIST.till}, {LIST.entries.toLocaleString("en-IN")} entries.{" "}
          <a href={LIST.url} rel="noopener">
            Source PDF
          </a>
        </p>
      </footer>
    </>
  );
}

/**
 * One blister pocket. Lifts out into the medicine page on click; with
 * `backTarget` it is also where the medicine page drops back into.
 */
function PocketLink({
  p,
  salts,
  backTarget,
}: {
  p: Pocket;
  salts: string;
  backTarget: boolean;
}) {
  const to = `/m/${p.code}`;
  const either = useViewTransitionState(to);
  const next = useNavigation().location?.pathname === to;
  const lifting = backTarget ? either : next;
  return (
    <li>
      <Link
        to={to}
        viewTransition
        prefetch="intent"
        className={cx("pocket", lifting && "pocket--lift")}
      >
        <VisuallyHidden>{salts} </VisuallyHidden>
        <span className="pocket__strength">{p.strength || p.form || "—"}</span>
        {p.strength && p.form && <span className="pocket__form">{p.form}</span>}
        {p.pack && <span className="pocket__pack">Pack {p.pack}</span>}
        {p.exact && <span className="pocket__match">Matches your strip</span>}
      </Link>
    </li>
  );
}

/** A foil strip of pockets, printed with the salts it holds. */
export function Strip({
  title,
  pockets,
  headingLevel = 2,
  backTarget = true,
}: {
  title: string;
  pockets: Pocket[];
  headingLevel?: 2 | 3;
  backTarget?: boolean;
}) {
  const H = `h${headingLevel}` as const;
  return (
    <section className="strip">
      <H className="strip__print">{title}</H>
      <ul className="strip__pockets">
        {pockets.map((p) => (
          <PocketLink
            key={p.code}
            p={p}
            salts={title}
            backTarget={backTarget}
          />
        ))}
      </ul>
    </section>
  );
}
