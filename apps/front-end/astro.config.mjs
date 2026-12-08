// @ts-check

import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import sanity from "@sanity/astro";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

const base = process.env.ASTRO_BASE ?? "/";

// https://astro.build/config
export default defineConfig({
	site: "https://brigadelirio-atelie.com",
	base,
	outDir: process.env.ASTRO_OUT_DIR ?? "./dist",
	vite: { plugins: [tailwindcss()] },
	redirects: {
		"/home": base,
	},
	integrations: [
		sitemap({
			filter: (page) => !/\/admin(?:\/|$)/.test(new URL(page).pathname),
		}),
		sanity({
			projectId: "chpak0iy", // import.meta.env.PUBLIC_SANITY_PROJECT_ID,
			dataset: "production", // import.meta.env.PUBLIC_SANITY_DATASET,
			apiVersion: "2026-10-22",
			useCdn: false,
			studioBasePath: "/admin",
		}),
		react(),
	],
});
