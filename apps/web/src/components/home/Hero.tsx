// The promise, the one action, and the proof: a screen an agent builds while you watch, above the
// real products it learned from.
import { ConnectBar } from "../ConnectBar.tsx";
import { Examples } from "./examples/Examples.tsx";

export function Hero() {
  return (
    <section aria-labelledby="home-title" className="hero">
      <div className="frame hero-head">
        <h1 id="home-title" className="hero-title">
          Give your coding agent <br className="hidden sm:block" />
          real product UI
        </h1>
        <p className="hero-lede">
          It studies how good apps solve the screen, installs the code, and checks its own work.
        </p>
        <ConnectBar placement="home_hero" className="hero-connect" />
      </div>
      <div className="frame hero-stage">
        <Examples />
      </div>
    </section>
  );
}
