export function AccordionWalkthrough() {
  return (
    <section
      className="frame mt-24 grid gap-x-12 gap-y-6 md:grid-cols-[14rem_1fr]"
      aria-labelledby="accordion-walkthrough"
    >
      <h2 id="accordion-walkthrough" className="text-xl font-semibold tracking-[-0.025em]">
        Choose an accordion that fits your product
      </h2>
      <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-fg-muted">
        <p>
          <strong className="font-medium text-fg">Hypothetical brief:</strong> a restrained
          editorial SaaS FAQ, led by typography, with generous spacing, quiet borders, and motion
          that serves the interaction.
        </p>
        <p>
          Compare text-disclosure options side by side with the same realistic questions and answers
          in the surrounding interface. Decide whether one or several answers can stay open; try
          long questions at phone width, keyboard operation and visible focus, and reduced-motion
          behavior. Compare existing project dependencies with any additions, and keep source,
          author, and licence credits with copied code. A familiar project primitive can be right;
          image-hover accordions solve a different task.
        </p>
      </div>
    </section>
  );
}
