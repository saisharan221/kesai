// Skills the MCP serves as text: step-by-step guides an agent follows with Kesai's tools.
// Served as a prompt (`rebuild_like`) and a resource (`kesai://skills/rebuild-like`).

export const SKILL_URIS = ["kesai://skills/rebuild-like"] as const;

export const REBUILD_LIKE_SKILL = `# Skill: rebuild-like

Put one part of a real open-source product (e.g. "a command menu like Twenty's") into the user's app as working, licence-safe code that passes behaviour checks. Do it through the Kesai MCP alone. Do not read the original product's source.

## 1. Find the part
Call \`find_teardown({ query })\` with the user's words, e.g. \`"command menu like Twenty's but lighter"\`. Add \`componentType\` if you know it.
- Pick the top result unless its \`why\` shows it misses what the user asked for.
- No result: say so and fall back to \`compare_components\` for the type.

## 2. Read the dossier
Call \`get_part_dossier({ site, part })\`. Note five things:
- the states to support,
- the keyboard checks the original fails (the kit should fix them),
- the measured values, per element, each with the source line and token it came from, and the motion timings,
- the screen-reader transcript: what is spoken after each key, and which keys are silent,
- the licence verdict.

## 3. Get the kit
Call \`get_build_kit({ site, part })\`.
- **Kit exists:** run its \`installCmd\` in the user's project root. If get_build_kit says the registry is a local dev build, it isn't published: don't install it in the user's project; build from the dossier and say so. A shadcn-compatible setup (components.json) is needed: run \`npx shadcn init\` first if it is missing.
- **\`kind: "rebuild"\`:** the original is copyleft or otherwise unsafe to copy. The kit is clean-room code under its own licence. Never paste code from the original repo into the user's app.
- **\`kind: "extracted"\`:** keep the credit header in every file and the licence notice.
- **No kit:** build from the closest match in the dossier (install it), then add what its \`diff.missing\` lists. Use the dossier's states and keyboard checks as the spec.

## 4. Wire it in
Render the part in the user's app. Use the dossier's measured values for every size, spacing, radius, colour, shadow and timing you set or adjust: they were read from the running original. Don't estimate values from the screenshots. Where a value names a token, map that token to the user's theme (\`get_design_md({ site })\` shows what it means); otherwise use the value. Then check the build:
- every state from the dossier renders,
- light and dark,
- phone width.

## 5. Verify
1. Call \`verify_build({ site, part })\` for the command (the behaviour spec the kit installed), then run it against the user's dev server.
2. Pass the output back unchanged: \`verify_build({ site, part, result })\`.
3. Fix what it lists, then rerun until \`verdict: "pass"\`. A pass marked behaviour only means the visual comparison didn't run: it is not a full match.

## 6. Report
Tell the user:
- the part and the kit installed (kind, licence, credit),
- the verify result (behaviour passed/total; visual score vs published, or "visual not run"),
- what you could not verify.
`;
