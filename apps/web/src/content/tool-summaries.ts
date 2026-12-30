/**
 * Every MCP tool in one line (120 characters at most), for /llms.txt and the server card. The full
 * descriptions are the server's own (mcp-tools.json); a test keeps the two lists equal.
 * In the order an agent meets them.
 */
export const TOOL_SUMMARIES: Record<string, string> = {
  start_build: "The way in for any request: a component, a landing page or an app screen.",
  get_design_playbook: "The method, step by step, and a checklist for the screen you are building.",
  find_references:
    "Real product screens for a pattern: measured specs, why they work and the parts in them.",
  find_teardown:
    "Working parts of real products: tables, filters, charts, command menus, boards, calendars.",
  get_build_kit:
    "One part's install command, files, licence and wiring, and the problems it already fixes.",
  get_part_dossier:
    "Everything known about one part: its states, measurements, keyboard behaviour and source.",
  verify_build: "Checks that the part you installed behaves like the published one.",
  get_design_md: "A product's design system as DESIGN.md, taken from its theme source.",
  find_sections:
    "Landing-page sections of real open-source sites: heroes, bento grids, code showcases, footers.",
  get_section:
    "How one section is built: its specs, its source lines and what to change before reuse.",
  compare_components:
    "One component type across libraries, side by side: size, primitive, licence, install command.",
  search_components: "Finds components by name, type, size, primitive or licence.",
  get_component_source: "A component's source and install command, with its licence and credit.",
  find_components_like: "The open-source components closest to a part of a real product.",
  list_libraries: "Component libraries with their licence, stars and number of previews.",
  get_library: "One library: its licence, stars and measured components.",
  get_site: "One product's teardown: its screens, their parts and what each is built with.",
  get_shortlist: "The components in a shortlist someone shared.",
  check_design:
    "Checks the rendered page for signs of AI slop, accessibility basics and drift from your specs.",
  send_feedback: "Tells the Kesai team what was missing, wrong or slow.",
};
