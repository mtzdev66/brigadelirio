import { defineConfig, devices } from "@playwright/test";

const PORT = 4323;
const baseURL = `http://localhost:${PORT}/brigadelirio/`;

/**
 * Smoke test for the Cloudflare Pages project-site deployment shape. It builds and
 * serves the fixture catalog under `/brigadelirio/` so root-relative links and
 * redirects cannot silently break in production.
 */
export default defineConfig({
	testDir: "./tests/e2e-base",
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: 1,
	reporter: [["list"]],
	outputDir: "test-results-base",
	timeout: 60_000,
	expect: { timeout: 10_000 },

	use: {
		baseURL,
		trace: "on-first-retry",
		screenshot: "only-on-failure",
		actionTimeout: 10_000,
		locale: "pt-BR",
	},

	projects: [
		{
			name: "chromium-base-path",
			use: {
				...devices["Desktop Chrome"],
				viewport: { width: 1280, height: 800 },
			},
		},
	],

	webServer: {
		command: "pnpm preview:e2e:base",
		url: baseURL,
		reuseExistingServer: false,
		timeout: 120_000,
		cwd: ".",
	},
});
