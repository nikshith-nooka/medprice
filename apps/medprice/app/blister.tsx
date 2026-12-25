import { SkipLink, VisuallyHidden, cx } from "@civic/ui";
import type { ReactNode } from "react";
import { Link, useNavigation, useViewTransitionState } from "react-router";
import { LIST, type Pocket } from "./lib/format";

/** Skip link, wordmark and the footer every page carries. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <header className="page masthead pt-5">
        <Link to="/" className="wordmark">
          MedPrice
        </Link>
        <p className="stamp">List till {LIST.till}</p>
      </header>
      <main id="main" className="page grow pb-16">
        {children}
      </main>
      <footer className="page footer">
        <p className="footer__warning">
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

/** A strip of ten with one taken. Decoration for the empty home page. */
export function StripArt() {
  return (
    <div className="art" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} />
      ))}
    </div>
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
  const label = p.strength || p.form || "—";
  // Longest run that can't wrap: strengths keep "250 mg/5 ml" on one line.
  const long = Math.max(...label.split(" ").map((w) => w.length)) > 7;
  return (
    <li>
      <Link
        to={to}
        viewTransition
        prefetch="intent"
        className={cx("pocket", lifting && "pocket--lift")}
      >
        <VisuallyHidden>{salts} </VisuallyHidden>
        <span
          className={cx("pocket__strength", long && "pocket__strength--long")}
        >
          {label}
        </span>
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
