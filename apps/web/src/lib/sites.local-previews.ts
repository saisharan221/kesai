// Dev only: the catalog entries that local site bundles match against, copied from kesai.dev's
// public component pages (`/c/<id>`) on 2026-12-06. A local dev server has no catalog database,
// so without these every match would be dropped as "not live". `cardBox` is measured from each
// card image (the component's box, below any blurred page trigger) on the same day. Add an entry
// when a new local bundle matches a preview that isn't here; ids missing from this list are
// dropped, as in production.
import type { MatchEntry } from "./sites.server.ts";

export const LOCAL_PREVIEWS: readonly MatchEntry[] = [
  {
    id: "shadcn/command",
    lib: "shadcn",
    item: "command",
    title: "Command",
    library: "shadcn/ui",
    libraryUrl: "/libraries/shadcn",
    componentUrl: "/c/shadcn/command",
    homepage: "https://ui.shadcn.com",
    author: "shadcn-ui",
    licence: "MIT",
    adapter: "registry",
    adapterLabel: "shadcn registry",
    facts: {
      primitives: ["Radix UI"],
      engines: [],
      packages: ["cmdk"],
      versions: {
        cmdk: "1.1.1",
      },
      filesAdded: 4,
    },
    sizeKB: 7,
    install: "npx shadcn@latest add command",
    path: "https://previews.kesai.dev/shadcn/p/command.html",
    sourceFile: "https://previews.kesai.dev/shadcn/src/command.json",
    thumbs: {
      light: "https://previews.kesai.dev/shadcn/thumbs/command-open-light.webp",
      dark: "https://previews.kesai.dev/shadcn/thumbs/command-open-dark.webp",
      phone: "https://previews.kesai.dev/shadcn/thumbs/command-phone.webp",
    },
    height: {
      desktop: 480,
      phone: 96,
    },
    featured: true,
    autoOpen: true,
    tone: {
      dark: "#0a0a0a",
      light: "#ffffff",
    },
    logo: "https://previews.kesai.dev/logos/128/shadcn.png",
    card: {
      light: "https://previews.kesai.dev/shadcn/thumbs/command-open-card-light.webp",
      dark: "https://previews.kesai.dev/shadcn/thumbs/command-open-card-dark.webp",
    },
    cardBox: {
      light: {
        x: 0.285,
        y: 0.346,
        w: 0.43,
        h: 0.554,
      },
      dark: {
        x: 0.287,
        y: 0.35,
        w: 0.427,
        h: 0.55,
      },
    },
  },
  {
    id: "react-aria-components/command-menu",
    lib: "react-aria-components",
    item: "command-menu",
    title: "Command palette",
    library: "React Aria Components",
    libraryUrl: "/libraries/react-aria-components",
    componentUrl: "/c/react-aria-components/command-menu",
    homepage: "https://react-spectrum.adobe.com/react-aria",
    author: "adobe",
    licence: "Apache-2.0",
    adapter: "npm",
    adapterLabel: "npm package",
    facts: {
      primitives: ["React Aria"],
      engines: [],
      packages: ["react-aria-components", "lucide-react"],
      versions: {
        "lucide-react": "1.87.0",
        "react-aria-components": "1.23.0",
      },
      filesAdded: 1,
    },
    sizeKB: 5,
    install: "npm i react-aria-components lucide-react",
    path: "https://previews.kesai.dev/react-aria-components/p/command-menu.html",
    sourceFile: "https://previews.kesai.dev/react-aria-components/src/command-menu.json",
    thumbs: {
      light: "https://previews.kesai.dev/react-aria-components/thumbs/command-menu-open-light.webp",
      dark: "https://previews.kesai.dev/react-aria-components/thumbs/command-menu-open-dark.webp",
      phone: "https://previews.kesai.dev/react-aria-components/thumbs/command-menu-phone.webp",
    },
    height: {
      desktop: 480,
      phone: 102,
    },
    featured: true,
    autoOpen: true,
    tone: {
      dark: "#090909",
      light: "#ffffff",
    },
    logo: "https://previews.kesai.dev/logos/128/react-aria-components.png",
    card: {
      light:
        "https://previews.kesai.dev/react-aria-components/thumbs/command-menu-open-card-light.webp",
      dark: "https://previews.kesai.dev/react-aria-components/thumbs/command-menu-open-card-dark.webp",
    },
    cardBox: {
      light: {
        x: 0.135,
        y: 0.174,
        w: 0.73,
        h: 0.726,
      },
      dark: {
        x: 0.12,
        y: 0.178,
        w: 0.762,
        h: 0.723,
      },
    },
  },
  {
    id: "mantine/command-menu",
    lib: "mantine",
    item: "command-menu",
    title: "Spotlight",
    library: "Mantine",
    libraryUrl: "/libraries/mantine",
    componentUrl: "/c/mantine/command-menu",
    homepage: "https://mantine.dev",
    author: "mantinedev",
    licence: "MIT",
    adapter: "npm",
    adapterLabel: "npm package",
    facts: {
      primitives: [],
      engines: [],
      packages: ["@mantine/core", "@mantine/hooks", "@mantine/spotlight", "lucide-react"],
      versions: {
        "lucide-react": "1.87.0",
        "@mantine/core": "9.8.3",
        "@mantine/hooks": "9.8.3",
        "@mantine/spotlight": "9.8.3",
      },
      filesAdded: 1,
    },
    sizeKB: 8,
    install: "npm i @mantine/core @mantine/hooks @mantine/spotlight lucide-react",
    path: "https://previews.kesai.dev/mantine/p/command-menu.html",
    sourceFile: "https://previews.kesai.dev/mantine/src/command-menu.json",
    thumbs: {
      light: "https://previews.kesai.dev/mantine/thumbs/command-menu-open-light.webp",
      dark: "https://previews.kesai.dev/mantine/thumbs/command-menu-open-dark.webp",
      phone: "https://previews.kesai.dev/mantine/thumbs/command-menu-phone.webp",
    },
    height: {
      desktop: 480,
      phone: 100,
    },
    featured: true,
    autoOpen: true,
    tone: {
      dark: "#242424",
      light: "#ffffff",
    },
    logo: "https://previews.kesai.dev/logos/128/mantine.png",
    card: {
      light: "https://previews.kesai.dev/mantine/thumbs/command-menu-open-card-light.webp",
      dark: "https://previews.kesai.dev/mantine/thumbs/command-menu-open-card-dark.webp",
    },
    cardBox: {
      light: {
        x: 0.091,
        y: 0.111,
        w: 0.819,
        h: 0.789,
      },
      dark: {
        x: 0.081,
        y: 0.116,
        w: 0.838,
        h: 0.784,
      },
    },
  },
] as MatchEntry[];
