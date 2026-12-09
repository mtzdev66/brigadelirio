import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateBuildEnv } from "./env-validation.mjs";

const defaultFixturePath = fileURLToPath(
	new URL("../tests/fixtures/products.fixture.json", import.meta.url),
);
const fixturePath = resolve(
	process.env.PRODUCTS_FIXTURE_FILE ?? defaultFixturePath,
);

const env = {
	...process.env,
	PRODUCTS_FIXTURE_FILE: fixturePath,
<<<<<<< HEAD
	PUBLIC_SITE_URL:
		process.env.PUBLIC_SITE_URL ?? "https://www.brigadelirio.com",
=======
	PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL ?? "https://www.brigadelirio.com",
>>>>>>> 68231d1372686f279856b8cac4983fa7b1a76184
	PUBLIC_SANITY_PROJECT_ID: "fixture-project",
	PUBLIC_SANITY_DATASET: "fixture-dataset",
	PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER: "5511999999999",
};

const errors = validateBuildEnv(env);

if (errors.length > 0) {
	console.error("Invalid fixture build environment:\n");
	for (const error of errors) console.error(`- ${error}`);
	process.exit(1);
}

const result = spawnSync("astro", ["build"], { stdio: "inherit", env });

if (result.error) {
	throw result.error;
}

process.exit(result.status ?? 1);
