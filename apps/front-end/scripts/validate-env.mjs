import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validateBuildEnv } from "./env-validation.mjs";

const envFile = fileURLToPath(new URL("../.env", import.meta.url));
if (existsSync(envFile)) {
	process.loadEnvFile(envFile);
}

const errors = validateBuildEnv(process.env);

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
