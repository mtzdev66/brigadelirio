import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { SCHEMA_TYPES } from "./schemas";

const projectName = import.meta.env.PUBLIC_SANITY_PROJECT_NAME ?? "default";
const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID ?? "";
const dataset = import.meta.env.PUBLIC_SANITY_DATASET ?? "production";

export default defineConfig({
	name: projectName,
	title: "Brigadelirio",

	projectId: projectId,
	dataset: dataset,

	plugins: [structureTool(), visionTool()],

	schema: {
		types: SCHEMA_TYPES,
	},
});
