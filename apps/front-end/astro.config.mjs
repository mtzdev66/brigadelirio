// @ts-check

import react from "@astrojs/react";
import sanity from "@sanity/astro";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
	site: "https://www.brigadelirio.com",
	vite: { plugins: [tailwindcss()] },
	redirects: {
		"/home": "/",
	},
	integrations: [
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
