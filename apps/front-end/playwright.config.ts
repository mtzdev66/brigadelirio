import { defineConfig, devices } from "@playwright/test";

const PORT = 4322;
const baseURL = `http://localhost:${PORT}`;

/**
 * End-to-end smoke suite. It runs against the deterministic fixture build, so
 * it never depends on Sanity, Cloudinary, fonts, WhatsApp, or the network.
 *
 * The web server builds the fixture output first to prevent a stale `dist/`
 * from silently testing yesterday's content.
 */
export default defineConfig({
	testDir: "./tests/e2e",
	fullyParallel: false,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	workers: 1,
	reporter: [["list"], ["html", { open: "never" }]],
	outputDir: "test-results",
	timeout: 60_000,
	expect: { timeout: 10_000 },

	use: {
		baseURL,
		trace: "on-first-retry",
		screenshot: "only-on-failure",
		video: "retain-on-failure",
		actionTimeout: 10_000,
		locale: "pt-BR",
		timezoneId: "America/Sao_Paulo",
	},

	projects: [
		{
			name: "chromium-desktop",
			use: {
				...devices["Desktop Chrome"],
				viewport: { width: 1440, height: 900 },
			},
		},
		{
			name: "chromium-mobile",
			use: {
				...devices["iPhone 15 Pro"],
				browserName: "chromium",
			},
		},
	],

	webServer: {
		command: "pnpm preview:e2e",
		url: baseURL,
		reuseExistingServer: false,
		timeout: 120_000,
		cwd: ".",
	},
});
