import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const fixturePath = fileURLToPath(
	new URL("../tests/fixtures/products.fixture.json", import.meta.url),
);

const env = {
	...process.env,
	PRODUCTS_FIXTURE_FILE: fixturePath,
	PUBLIC_SANITY_PROJECT_ID: "fixture-project",
	PUBLIC_SANITY_DATASET: "fixture-dataset",
	PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER: "5511999999999",
};

const result = spawnSync("astro", ["build"], { stdio: "inherit", env });

if (result.error) {
	throw result.error;
}

process.exit(result.status ?? 1);
