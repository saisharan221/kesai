// The promise, the one action, and the proof: a real screen you can use before reading anything.
import { ConnectBar } from "../ConnectBar.tsx";
import { Stage } from "./Stage.tsx";
import type { PartFacts } from "./screens.ts";

export function Hero({ parts }: { parts: Readonly<Record<string, PartFacts>> }) {
  return (
    <section aria-labelledby="home-title" className="frame page-hero">
      <div className="page-hero-head">
        <div>
          <h1 id="home-title" className="page-title page-rise">
            Give your coding agent real product UI
          </h1>
          <p className="page-lede page-rise mt-5 [--step:1]">
            It studies how good apps solve the screen, installs the code, and checks its own work.
          </p>
        </div>
        <ConnectBar placement="home_hero" className="page-rise [--step:2]" />
      </div>
      <Stage parts={parts} />
    </section>
  );
}
