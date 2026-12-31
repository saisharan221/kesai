// One part, running on its own page: /demo/?part=umami/date-filter. The part's Teardowns page frames
// it. ?theme=dark|light sets the theme (else the system's); part-app.tsx has the rest.
import { mount } from "./part-app";

const root = document.getElementById("root");
if (root) void mount(root, new URLSearchParams(location.search));
