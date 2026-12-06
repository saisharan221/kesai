/**
 * A kit: one part of a real product, packaged so `npx shadcn add <url>` installs it.
 *
 *   items/<site>/<part>/kit.json   this manifest
 *   items/<site>/<part>/<file>     the files it ships (each listed in `files`)
 *
 * `kind: "extracted"` is the product's own code made standalone (permissive licences only, with
 * the copyright notice kept in every file). `kind: "rebuild"` is a clean-room rebuild of an
 * AGPL or otherwise non-copyable part on top of a catalogue component (`basis`), from a spec
 * written by an agent that read the source (`cleanRoom.specPath`) and built by one that did not.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

export const KIT_KINDS = ["extracted", "rebuild"] as const;
export type KitKind = (typeof KIT_KINDS)[number];

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lower-case-kebab slugs only");
const text = (max: number) => z.string().trim().min(3).max(max);

export const kitFileSchema = z
  .object({
    /** Path inside the kit folder, and the file name it installs as. */
    path: z.string().regex(/^[a-z0-9][a-z0-9./-]*\.(tsx|ts|css)$/, "kebab-case .tsx/.ts/.css"),
    type: z.enum([
      "registry:component",
      "registry:ui",
      "registry:lib",
      "registry:hook",
      "registry:file",
    ]),
    /** registry:file only: where it lands; `~/` is the project root (shadcn's convention). */
    target: z
      .string()
      .regex(/^(~\/)?[a-z0-9][a-z0-9./-]*$/)
      .refine((t) => !t.split("/").includes(".."), "Stay inside the project")
      .optional(),
  })
  .strict()
  .refine((f) => (f.type === "registry:file") === !!f.target, {
    message: "registry:file needs a target; other types must not set one",
    path: ["target"],
  });

export const kitManifestSchema = z
  .object({
    site: slug,
    /** The screen the part sits on in `tools/sites/content/<site>/site.json`. */
    screen: slug,
    part: slug,
    title: text(80),
    description: text(300),
    kind: z.enum(KIT_KINDS),
    /** SPDX id of the kit itself. */
    licence: z.string().regex(/^[A-Za-z0-9.+-]+$/),
    /** Rebuilds: the catalogue component it builds on (`<library>/<item>` in the catalogue). */
    basis: z.object({ library: slug, item: slug }).strict().optional(),
    credit: text(200),
    /** One line: what the installer must wire up (handlers, open state), or that nothing is needed. */
    wiring: text(300).optional(),
    /** One line: how it is themed (its own measured look, the host's tokens, how to switch). */
    theme: text(300).optional(),
    fixes: z
      .array(
        z
          .object({ check: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), note: text(200) })
          .strict(),
      )
      .max(12)
      .default([]),
    cleanRoom: z
      .object({ specPath: z.string().min(3), builderSawSource: z.literal(false) })
      .strict()
      .optional(),
    /** Extracted kits: the product files it came from, repo-relative at the site's pinned commit. */
    sourceFiles: z.array(z.string().min(1)).max(60).optional(),
    /**
     * Code from outside the product's repo that the kit copies or adapts (a design-system
     * package's styles, say), with its own licence; the site's licence scan cannot see it.
     */
    thirdParty: z
      .array(
        z
          .object({
            /** npm package name, e.g. `@umami/react-zen`. */
            package: z.string().trim().min(1).max(214),
            /** The exact version copied from. */
            version: z.string().trim().min(1).max(60),
            /** SPDX id. */
            licence: z.string().regex(/^[A-Za-z0-9.+-]+$/),
            /** What was taken. */
            note: z.string().trim().min(6).max(200).optional(),
          })
          .strict(),
      )
      .max(20)
      .optional(),
    /** npm packages the kit imports. */
    dependencies: z.array(z.string().min(1)).default([]),
    /** npm packages only its dev files import (e.g. @playwright/test for the shipped spec). */
    devDependencies: z.array(z.string().min(1)).default([]),
    /** shadcn registry items it needs (e.g. `command`). */
    registryDependencies: z.array(z.string().min(1)).default([]),
    /** CSS variables per theme, merged into the app's stylesheet by shadcn. */
    cssVars: z
      .object({
        theme: z.record(z.string(), z.string()).optional(),
        light: z.record(z.string(), z.string()).optional(),
        dark: z.record(z.string(), z.string()).optional(),
      })
      .strict()
      .optional(),
    /** Plain CSS rules (selectors, at-rules) shadcn merges into the app's stylesheet. */
    css: z.record(z.string(), z.unknown()).optional(),
    files: z.array(kitFileSchema).min(1),
  })
  .strict()
  .superRefine((kit, ctx) => {
    if (kit.kind === "rebuild") {
      if (!kit.basis)
        ctx.addIssue({ code: "custom", path: ["basis"], message: "A rebuild names its basis" });
      if (!kit.cleanRoom)
        ctx.addIssue({
          code: "custom",
          path: ["cleanRoom"],
          message: "A rebuild records its clean room",
        });
    }
    if (kit.kind === "extracted" && kit.cleanRoom) {
      ctx.addIssue({
        code: "custom",
        path: ["cleanRoom"],
        message: "Extracted kits are not clean-room",
      });
    }
    const names = kit.files.map((f) => path.basename(f.path));
    if (new Set(names).size !== names.length) {
      ctx.addIssue({
        code: "custom",
        path: ["files"],
        message: "File names must be unique (they install flat)",
      });
    }
  });
export type KitManifest = z.output<typeof kitManifestSchema>;

export const ITEMS_DIR = path.resolve(import.meta.dir, "../items");

export interface LoadedKit {
  dir: string;
  manifest: KitManifest;
  /** File contents by manifest path. */
  contents: Map<string, string>;
}

/** Every `items/<site>/<part>/kit.json`, validated, with its files read. */
export function loadKits(root = ITEMS_DIR): LoadedKit[] {
  const kits: LoadedKit[] = [];
  if (!fs.existsSync(root)) return kits;
  for (const site of fs.readdirSync(root).sort()) {
    const siteDir = path.join(root, site);
    if (!fs.statSync(siteDir).isDirectory()) continue;
    for (const part of fs.readdirSync(siteDir).sort()) {
      const dir = path.join(siteDir, part);
      const file = path.join(dir, "kit.json");
      if (!fs.existsSync(file)) continue;
      const parsed = kitManifestSchema.safeParse(JSON.parse(fs.readFileSync(file, "utf8")));
      if (!parsed.success) {
        throw new Error(`${path.relative(root, file)}: ${z.prettifyError(parsed.error)}`);
      }
      const manifest = parsed.data;
      if (manifest.site !== site || manifest.part !== part) {
        throw new Error(
          `${path.relative(root, file)}: site/part must match its folder (${site}/${part})`,
        );
      }
      const contents = new Map<string, string>();
      for (const f of manifest.files) {
        const p = path.join(dir, f.path);
        if (!fs.existsSync(p)) throw new Error(`${site}/${part}: missing file ${f.path}`);
        contents.set(f.path, fs.readFileSync(p, "utf8"));
      }
      kits.push({ dir, manifest, contents });
    }
  }
  return kits;
}
