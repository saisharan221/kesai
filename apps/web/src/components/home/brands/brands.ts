// Four made-up businesses, to show one part taking on a site's own theme. Their colours are in
// styles/brands.css, where a site's own stylesheet has them. In the order of the rainbow, so that
// each colour gets on with the next.

export const BRANDS = [
  {
    id: "halden",
    name: "Halden & Moss",
    look: "dark",
    event: {
      title: "Kitchen consultation",
      description: "An hour with our timber, stone and hardware samples.",
      durationMinutes: 60,
      location: "The workshop, Harbury",
      host: { name: "Wren Hallowell" },
    },
  },
  {
    id: "voltline",
    name: "Voltline",
    look: "light",
    event: {
      title: "Home charger survey",
      description: "We check your fuse box and where the cable will run.",
      durationMinutes: 30,
      location: "At your address",
      host: { name: "Tomas Reyes" },
    },
  },
  {
    id: "fennel",
    name: "Fennel Clinic",
    look: "dark",
    event: {
      title: "First appointment",
      description: "Bring your last test results if you have them.",
      durationMinutes: 45,
      location: "12 Rye Lane, second floor",
      host: { name: "Dr Ines Varga" },
    },
  },
  {
    id: "osprey",
    name: "Osprey",
    look: "light",
    event: {
      title: "Sailing lesson",
      description: "Two hours on the water. We lend you the jacket.",
      durationMinutes: 120,
      location: "Pier 4, Lowhaven",
      host: { name: "Teodor Vask" },
    },
  },
] as const;

export type Brand = (typeof BRANDS)[number];
export type BrandId = Brand["id"];
