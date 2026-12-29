// One page, two uses, chosen by the address:
//
//   /demo/?scene=analytics       a whole screen, for the landing page
//   /demo/?part=umami/date-filter  one part, for its Teardowns page
//
// ?theme=dark|light sets the theme (else the system's); see scene-app.tsx and part-app.tsx.
const params = new URLSearchParams(location.search);
const root = document.getElementById("root");

if (root && params.has("scene")) {
  void import("./scene-app").then((m) => m.mount(root, params));
} else if (root) {
  void import("./part-app").then((m) => m.mount(root, params));
}

export {};
