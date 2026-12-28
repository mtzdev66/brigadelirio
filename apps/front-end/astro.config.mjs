// @ts-check

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import sanity from "@sanity/astro";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

const root = fileURLToPath(new URL(".", import.meta.url));
const envFile = join(root, ".env");
if (!process.env.PUBLIC_SITE_URL && existsSync(envFile)) {
	process.loadEnvFile(envFile);
}
const base = process.env.ASTRO_BASE ?? "/";
const site = (process.env.PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

if (!site) {
	throw new Error(
		"PUBLIC_SITE_URL is required. Set it in apps/front-end/.env, for example https://www.example.com.",
	);
}

const SITE_FILES = [
	"robots.txt",
	"ai.txt",
	"llms.txt",
	".well-known/security.txt",
];

/**
 * Writes the plain-text policy files into the build output with the configured
 * site URL substituted, so no domain is hardcoded in the repository.
 *
 * @type {() => import("astro").AstroIntegration}
 */
const siteFiles = () => ({
	name: "brigadelirio-site-files",
	hooks: {
		"astro:build:done": async ({ dir }) => {
			const outDir = fileURLToPath(dir);
			const templatesDir = fileURLToPath(
				new URL("./src/site-files/", import.meta.url),
			);

			await Promise.all(
				SITE_FILES.map(async (file) => {
					const template = await readFile(join(templatesDir, file), "utf8");
					const target = join(outDir, file);
					await mkdir(dirname(target), { recursive: true });
					await writeFile(target, template.replaceAll("__SITE_URL__", site));
				}),
			);
		},
	},
});

// https://astro.build/config
export default defineConfig({
	site,
	base,
	outDir: process.env.ASTRO_OUT_DIR ?? "./dist",
	vite: { plugins: [tailwindcss()] },
	redirects: {
		"/home": base,
	},
	integrations: [
		sitemap({
			filter: (page) => {
				const pathname = new URL(page).pathname;
				return !/\/admin(?:\/|$)/.test(pathname) && pathname !== "/404";
			},
		}),
		sanity({
			projectId: "chpak0iy", // import.meta.env.PUBLIC_SANITY_PROJECT_ID,
			dataset: "production", // import.meta.env.PUBLIC_SANITY_DATASET,
			apiVersion: "2026-10-22",
			useCdn: false,
			studioBasePath: "/admin",
		}),
		react(),
		siteFiles(),
	],
});
