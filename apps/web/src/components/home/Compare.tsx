// One part as the libraries people choose between draw it: same content, real size, each on its own
// page colour. The pictures are photographs of the live previews (tools/kits-demo/scripts/libraries.ts);
// the live ones are a click away.
import { button } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { type CSSProperties, useId, useState } from "react";
import { Tabs } from "../Tabs.tsx";
import { COMPARED, type ComparedType, LIBRARY_NAMES, pictureOf, SHOTS } from "./compared.ts";

const TABS = COMPARED.map((c) => ({ id: c.type, label: c.label }));

export function Compare() {
  const uid = useId();
  const [type, setType] = useState<ComparedType>(COMPARED[0].type);
  const part = COMPARED.find((c) => c.type === type) ?? COMPARED[0];
  const shots = Object.entries(SHOTS[part.type]);
  const warm = (next: ComparedType) => {
    const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    for (const id of Object.keys(SHOTS[next])) new Image().src = pictureOf(id, theme);
  };
  return (
    <section aria-labelledby={`${uid}-title`} className="page-section frame">
      <div className="page-split">
        <h2 id={`${uid}-title`} className="page-heading">
          Still choosing a library?
        </h2>
        <p className="page-lede">See the same part in each one, live and side by side.</p>
      </div>
      <div className="mt-[clamp(2rem,4vw,3rem)] flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <Tabs
          items={TABS}
          value={part.type}
          onChange={setType}
          onIntent={warm}
          label="Part"
          panelId={`${uid}-panel`}
          idPrefix={uid}
          className="max-sm:-mx-(--frame-x) max-sm:max-w-none max-sm:px-(--frame-x)"
        />
        <Link
          to="/compare/$type"
          params={{ type: part.type }}
          className={button("secondary", "md", "max-sm:hidden")}
        >
          More {part.plural}
        </Link>
      </div>
      <div
        key={part.type}
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={`${uid}-${part.type}`}
        className="home-band"
        style={{ "--columns": shots.length } as CSSProperties}
      >
        {shots.map(([id, shot]) => {
          const [lib = "", item = ""] = id.split("/");
          const name = LIBRARY_NAMES[lib] ?? lib;
          return (
            <Link
              key={id}
              to="/c/$lib/$"
              params={{ lib, _splat: item }}
              className="home-swatch"
              style={{ "--dark": shot.dark.page, "--light": shot.light.page } as CSSProperties}
            >
              <span aria-hidden="true" className="home-swatch-name">
                {name}
              </span>
              <span className="home-swatch-part">
                {(["dark", "light"] as const).map((theme) => (
                  <img
                    key={theme}
                    src={pictureOf(id, theme)}
                    alt={`${name} ${part.label.toLowerCase()}`}
                    width={shot[theme].width}
                    height={shot[theme].height}
                    loading="lazy"
                    decoding="async"
                    className={theme === "dark" ? "only-dark" : "only-light"}
                    style={{ width: shot[theme].width }}
                  />
                ))}
              </span>
            </Link>
          );
        })}
      </div>
      <Link
        to="/compare/$type"
        params={{ type: part.type }}
        className={button("secondary", "md", "mt-6 sm:hidden")}
      >
        More {part.plural}
      </Link>
    </section>
  );
}
