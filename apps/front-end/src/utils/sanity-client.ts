import { createClient } from "@sanity/client";

let clientInstance: ReturnType<typeof createClient> | null = null;

export function getSanityClient() {
	if (clientInstance) return clientInstance;
	clientInstance = createClient({
		projectId: import.meta.env.PUBLIC_SANITY_PROJECT_ID,
		dataset: import.meta.env.PUBLIC_SANITY_DATASET ?? "production",
		apiVersion: "2024-01-01",
		useCdn: true,
	});
	return clientInstance;
}
