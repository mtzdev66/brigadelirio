import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Components that build Sanity image URLs need a project id at module load.
vi.stubEnv("PUBLIC_SANITY_PROJECT_ID", "fixture-project");

afterEach(() => {
	cleanup();
});
