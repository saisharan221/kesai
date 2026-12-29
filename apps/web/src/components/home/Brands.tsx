// One booking page, four made-up businesses. Picking a name changes only the theme variables the
// part reads, which is what adding it to a real site does.
import { BRANDS, type BrandId } from "@cc/kits-demo/brands";
import { type CSSProperties, useId, useRef, useState } from "react";
import { tabKeys } from "../mcp-ui.ts";
import { useScene, useStartNearby, useTried } from "../useScene.ts";
import { LiveScreen, posterSrc } from "./LiveScreen.tsx";
import { WORDMARKS } from "./wordmarks.ts";

const IDS = BRANDS.map((b) => b.id);

function Wordmark({ id }: { id: BrandId }) {
  const { width, path } = WORDMARKS[id];
  return (
    <svg viewBox={`0 -76 ${width} 100`} className="home-wordmark" aria-hidden="true">
      <path d={path} fill="currentColor" />
    </svg>
  );
}

export function Brands() {
  const uid = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<BrandId>(BRANDS[0].id);
  const scene = useScene();
  const tried = useTried(scene.frame, "brand");
  const brand = BRANDS.find((b) => b.id === id) ?? BRANDS[0];
  const start = () => scene.show({ scene: "brand", brand: id });
  useStartNearby(panel, () => {
    if (!scene.src) start();
  });
  const pick = (next: BrandId) => {
    tried();
    setId(next);
    if (scene.ready) scene.send({ brand: next });
    else if (scene.src) scene.show({ scene: "brand", brand: next });
  };
  const warm = (next: BrandId) => {
    if (scene.src) return;
    const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    const phone = matchMedia("(max-width: 39.99rem)").matches;
    new Image().src = posterSrc(`brand-${next}`, theme, phone);
  };
  return (
    <section aria-labelledby={`${uid}-title`} className="frame page-section">
      <div
        ref={panel}
        className="home-brands"
        style={{ "--panel": brand.panel, "--on-panel": brand.onPanel } as CSSProperties}
      >
        <div className="home-brands-copy">
          <h2 id={`${uid}-title`} className="page-heading">
            Make it look like yours
          </h2>
          <p className="home-brands-line">
            One booking page on four made-up brands. Only the theme changes.
          </p>
          <div
            role="tablist"
            aria-label="Brand"
            aria-orientation="vertical"
            className="home-wordmarks"
            onKeyDown={(e) => tabKeys(e, IDS, id, pick)}
          >
            {BRANDS.map((b) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                id={`${uid}-${b.id}`}
                data-tab={b.id}
                aria-selected={b.id === id}
                aria-controls={`${uid}-panel`}
                aria-label={b.name}
                tabIndex={b.id === id ? 0 : -1}
                onClick={() => pick(b.id)}
                onPointerEnter={() => warm(b.id)}
              >
                <Wordmark id={b.id} />
              </button>
            ))}
          </div>
        </div>
        <div
          id={`${uid}-panel`}
          role="tabpanel"
          aria-labelledby={`${uid}-${id}`}
          className="home-brands-app"
        >
          <LiveScreen
            scene={scene}
            picture={`brand-${id}`}
            alt={`${brand.name}'s booking page in its own colours and typeface: what is being booked, and a month to pick a day from`}
            title="booking page"
            width={576}
            height={620}
            onStart={() => {
              tried();
              start();
            }}
          />
        </div>
      </div>
    </section>
  );
}
