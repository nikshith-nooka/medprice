import { useState } from "react";
import {
  Button,
  Dialog,
  Field,
  SkipLink,
  startViewTransition,
  Toast,
} from "@civic/ui";
import type { Route } from "./+types/ui-demo";

export function meta(): Route.MetaDescriptors {
  return [
    { title: "UI primitives · MedPrice" },
    { name: "robots", content: "noindex" },
  ];
}

// Sample cards to show the look; not data.
const pockets = ["Paracetamol 500 mg", "Paracetamol 650 mg"];

export default function UiDemo() {
  const [query, setQuery] = useState("");
  const [tried, setTried] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);

  return (
    <>
      <SkipLink />
      <main id="main" className="mx-auto grid max-w-3xl gap-10 p-6">
        <header className="grid gap-2">
          <h1 className="text-4xl">MedPrice primitives</h1>
          <p className="text-(--muted)">
            Not an official government site. <a href="/">Back to home</a>
          </p>
        </header>

        <section aria-labelledby="search" className="grid gap-3">
          <h2 id="search" className="text-2xl">
            Field and buttons
          </h2>
          <form
            role="search"
            noValidate
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setTried(true);
            }}
          >
            <Field
              label="What's printed on your strip?"
              hint="The composition, for example “Paracetamol 500 mg”."
              error={tried && !query.trim() ? "Type the composition." : ""}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className="flex flex-wrap gap-3">
              <Button type="submit" variant="primary">
                Find generic
              </Button>
              <Button onClick={() => setQuery("")}>Clear</Button>
              <Button disabled>Disabled</Button>
            </div>
          </form>
        </section>

        <section aria-labelledby="pockets" className="grid gap-3">
          <h2 id="pockets" className="text-2xl">
            Blister pockets
          </h2>
          <p className="text-(--muted)">Sample cards, not real results.</p>
          {chosen ? (
            <div className="grid gap-2 rounded-(--radius) bg-(--surface) p-6 [view-transition-name:pocket]">
              <h3 className="text-xl tabular-nums">{chosen}</h3>
              <p className="font-semibold text-(--accent)">
                Jan Aushadhi generic
              </p>
              <p className="text-(--danger) line-through">Brand MRP</p>
              <div>
                <Button
                  onClick={() => startViewTransition(() => setChosen(null))}
                >
                  Back to results
                </Button>
              </div>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3">
              {pockets.map((p) => (
                <li key={p}>
                  <button
                    type="button"
                    className="w-full rounded-(--radius) bg-(--surface) p-4 text-left font-semibold tabular-nums"
                    onClick={() => startViewTransition(() => setChosen(p))}
                  >
                    {p}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="dialog-toast" className="grid gap-3">
          <h2 id="dialog-toast" className="text-2xl">
            Dialog and toast
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setDialogOpen(true)}>Open dialog</Button>
            <Button onClick={() => setToast("List saved on this phone.")}>
              Show toast
            </Button>
          </div>
        </section>

        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Ask your pharmacist"
        >
          <p>
            Check the generic with your doctor or pharmacist before you switch.
          </p>
        </Dialog>
        <Toast>{toast}</Toast>
      </main>
    </>
  );
}
