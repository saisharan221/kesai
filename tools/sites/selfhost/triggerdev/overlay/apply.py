# Kesai capture overlay, local checkout only: source tags in Vite, and listen on loopback.
import pathlib, sys
web = pathlib.Path(sys.argv[1]) / "apps/webapp"
def patch(file, old, new):
    p = web / file
    text = p.read_text()
    if new in text:
        return
    assert old in text, f"{file}: {old!r} not found"
    p.write_text(text.replace(old, new, 1))
patch("vite.config.ts", 'import tsconfigPaths from "vite-tsconfig-paths";',
      'import tsconfigPaths from "vite-tsconfig-paths";\n// @ts-expect-error plain .mjs\nimport { kesaiSourceTags } from "./kesai/kesai-vite.mjs";')
patch("vite.config.ts", "  plugins: [\n    remix({",
      '  plugins: [\n    kesaiSourceTags(),\n    remix({')
patch("server.ts", "app.listen(port, () => {", 'app.listen(Number(port), "127.0.0.1", () => {')
