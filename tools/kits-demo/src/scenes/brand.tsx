// Cal.com's booking page with theme="host": it reads the shadcn variables of the page it is on, so
// the variables and the typeface are all that change between businesses. The page around the frame
// picks one (scene-app.tsx).
import { useLayoutEffect } from "react";
import { Booker, weekdayAvailability } from "@/components/calcom-booker";
import { THEMES } from "./brand-themes";
import { BRANDS } from "./brands";
import type { SceneProps } from "./index";
import { Take } from "./take";

const TODAY = new Date(2026, 11, 10);
const PICKED = new Date(2026, 11, 15);

export default function BrandScene({ theme, brand }: SceneProps) {
  const id = BRANDS.find((b) => b.id === brand)?.id ?? BRANDS[0].id;
  const { font, event, [theme]: tokens } = THEMES[id];
  // On the root element, where a site's own stylesheet has them.
  useLayoutEffect(() => {
    const { style } = document.documentElement;
    for (const [name, value] of Object.entries(tokens)) style.setProperty(`--${name}`, value);
    style.setProperty("--ring", tokens.primary);
    style.setProperty("--font-sans", font);
  }, [tokens, font]);
  return (
    <Take part="calcom/booker" className="scene-brand h-dvh overflow-hidden antialiased">
      <Booker
        theme="host"
        event={event}
        timezone="Europe/London"
        today={TODAY}
        defaultSelectedDate={PICKED}
        availability={weekdayAvailability}
        defaultTimeFormat="24h"
      />
    </Take>
  );
}
