// The questions of a catalogue page with their answers in plain sight: nothing to open. The story
// pages have Questions.tsx. Each page's route publishes the same ones as FAQPage data.
import { quietLink } from "@cc/ui";
import type { QA } from "../content/faq.ts";
import { GroupHeading } from "./GroupHeading.tsx";
import { ReadMore } from "./ReadMore.tsx";

export function Answers({ title, items }: { title: string; items: readonly QA[] }) {
  return (
    <section aria-labelledby="answers" className="mt-28">
      <GroupHeading id="answers">{title}</GroupHeading>
      <dl className="grid gap-x-16 gap-y-10 md:grid-cols-2">
        {items.map((item) => (
          <div key={item.q}>
            <dt className="text-base font-medium text-fg">{item.q}</dt>
            <dd className="mt-2 max-w-prose text-ui leading-relaxed text-fg-muted">
              {item.a}
              <ReadMore more={item.more} className={quietLink} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
