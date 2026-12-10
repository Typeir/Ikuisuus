/**
 * @fileoverview Next.js 16 config
 *
 * @module next.config
 * @version 2.0.0
 * @author Typeir
 * @since 2026-07-10
 */

import withBundleAnalyzer from "@next/bundle-analyzer";
import withMDX from "@next/mdx";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
} from "next/constants";
import { createHash } from "crypto";
import { readdirSync, readFileSync, statSync } from "fs";
import path from "path";

const withBundleAnalyzerConfig = withBundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

/**
 * MDX loader with plugins given by name, because Turbopack takes no functions.
 */
const withMdx = withMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [
      "remark-gfm",
      "remark-math",
      path.join(__dirname, ".mdx-plugins/remarkAspect.mjs"),
      path.join(__dirname, ".mdx-plugins/remarkDiceRoll.mjs"),
      path.join(__dirname, ".mdx-plugins/remarkUnit.mjs"),
    ],
    rehypePlugins: ["rehype-katex"],
  },
});

const withNextIntl = createNextIntlPlugin({
  requestConfig: "./src/i18n/request.ts",
});

/** Paths whose bytes decide how an OG card is drawn. */
const OG_SOURCE_PATHS = [
  "src/lib/seo/og",
  "src/lib/seo/extractDescription.ts",
  "src/lib/md",
  "src/lib/units",
  "src/lib/raster",
  "src/lib/images",
  "src/lib/metadata/contentTypes.ts",
  "src/app/api/og",
  "public/fonts",
  "package-lock.json",
];

/**
 * Lists every file under a path, sorted.
 *
 * @param {string} target - Absolute file or directory path.
 * @returns {string[]} Absolute file paths, none when the path is missing as on a host that received only the build output.
 */
function listFiles(target: string): string[] {
  const stats = statSync(target, { throwIfNoEntry: false });
  if (!stats) return [];
  if (!stats.isDirectory()) return [target];
  return readdirSync(target)
    .sort()
    .flatMap((name) => listFiles(path.join(target, name)));
}

/**
 * Hashes the OG card rendering source.
 *
 * @returns {string} 16 hex characters that change when any file under `OG_SOURCE_PATHS` changes.
 */
function ogSourceVersion(): string {
  const hash = createHash("sha256");
  for (const root of OG_SOURCE_PATHS) {
    for (const file of listFiles(path.join(__dirname, root))) {
      hash.update(path.relative(__dirname, file).split(path.sep).join("/"));
      hash.update(readFileSync(file));
    }
  }
  return hash.digest("hex").slice(0, 16);
}

const nextConfig: NextConfig = {
  env: {
    OG_SOURCE_VERSION: ogSourceVersion(),
  },
  /**
   * Sass 16 reads `loadPaths`; `charset: false` keeps a BOM out of the output.
   */
  sassOptions: {
    loadPaths: [path.join(__dirname, "src/styles")],
    charset: false,
  },
  serverExternalPackages: [
    "@mikro-orm/core",
    "@mikro-orm/postgresql",
    "@mikro-orm/knex",
    "@resvg/resvg-js",
  ],
  pageExtensions: ["ts", "tsx", "mdx"],
  /** Leaves test, build and Foundry paths out of the function bundles. */
  outputFileTracingExcludes: {
    "**/*": [
      "./tests/**",
      "./scripts/**",
      "./foundry/**",
      "./.github/**",
      "./.ignore/**",
    ],
  },
  /**
   * Adds the content and its .meta mirror tree, which content routes read at
   * runtime.
   */
  outputFileTracingIncludes: {
    "**/*": ["./src/content/**", "./.meta/**", "./src/labs/**"],
  },
  generateBuildId: async () => {
    const run = process.env.GITHUB_RUN_ID;
    const sha = process.env.GITHUB_SHA;
    if (sha && run) {
      return `${sha}-${run}-${process.env.GITHUB_RUN_ATTEMPT ?? "1"}`;
    }
    return sha || `local-${Date.now()}`;
  },
  async redirects() {
    return [
      {
        source: "/",
        destination: "/en",
        permanent: false,
      },
    ];
  },
  /** SVG and GLSL loaders; path aliases come from tsconfig. */
  turbopack: {
    rules: {
      "*.svg": {
        condition: { not: "foreign" },
        loaders: ["@svgr/webpack"],
        as: "*.js",
      },
      "*.glsl": {
        loaders: ["./scripts/build/glslRawLoader.cjs"],
        as: "*.js",
      },
    },
  },
};

/** Test-only attributes stripped from production bundles. */
const PRODUCTION_STRIPPED_PROPS = ['^data-testid$', '^data-screenshot-action$'];

/**
 * Resolve Next.js config by phase; build-time fetch for dev/prod, runtime for others.
 *
 * @param {string} phase - Next.js build phase
 * @param {object} options - Phase-specific options
 * @param {NextConfig} options.defaultConfig - Default Next.js configuration
 * @returns {NextConfig} Resolved configuration with plugins applied
 */
function resolveConfig(
  phase: string,
  { defaultConfig }: { defaultConfig: NextConfig },
): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    process.env.CONTENT_FETCH_MODE = "build";
    return withBundleAnalyzerConfig(
      withNextIntl(
        withMdx({
          ...nextConfig,
          compiler: {
            reactRemoveProperties: { properties: PRODUCTION_STRIPPED_PROPS },
          },
        }),
      ),
    );
  }

  if (phase === PHASE_DEVELOPMENT_SERVER) {
    process.env.CONTENT_FETCH_MODE = "build";
    return withBundleAnalyzerConfig(withNextIntl(withMdx(nextConfig)));
  }

  process.env.CONTENT_FETCH_MODE = "runtime";
  return withBundleAnalyzerConfig(withNextIntl(withMdx(nextConfig)));
}

export default resolveConfig;
