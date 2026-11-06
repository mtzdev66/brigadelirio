import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const envFile = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(envFile)) {
	process.loadEnvFile(envFile);
}

const errors = [];

const sellerNumber = (
	process.env.PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER ?? ""
).replace(/\D/g, "");

if (!/^\d{10,15}$/.test(sellerNumber)) {
	errors.push(
		"PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER must contain a business phone number with 10 to 15 digits (country code included).",
	);
}

if (!process.env.PUBLIC_SANITY_PROJECT_ID) {
	errors.push(
		"PUBLIC_SANITY_PROJECT_ID is required for the Sanity content build.",
	);
}

if (!process.env.PUBLIC_SANITY_DATASET) {
	errors.push(
		"PUBLIC_SANITY_DATASET is required for the Sanity content build.",
	);
}

if (errors.length > 0) {
	console.error("Invalid environment configuration:\n");
	for (const error of errors) console.error(`- ${error}`);
	process.exit(1);
}

if (process.env.VITE_BRIGADELIRIO_WHATSAPP_NUMBER) {
	console.warn(
		"Warning: VITE_BRIGADELIRIO_WHATSAPP_NUMBER is no longer used. Use PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER instead.",
	);
}
