// The promise, the one action, and the proof: a real screen you can use before reading anything.
import { ConnectBar } from "../ConnectBar.tsx";
import { Stage } from "./Stage.tsx";
import type { PartFacts } from "./screens.ts";

export function Hero({ parts }: { parts: Readonly<Record<string, PartFacts>> }) {
  return (
    <section aria-labelledby="home-title" className="frame home-hero">
      <div className="home-hero-head">
        <div>
          <h1 id="home-title" className="home-title">
            Give your coding agent real product UI
          </h1>
          <p className="home-lede mt-5">
            It studies how good apps solve the screen, installs the code, and checks its own work.
          </p>
        </div>
        <ConnectBar placement="home_hero" className="home-hero-connect" />
      </div>
      <Stage parts={parts} />
    </section>
  );
}
