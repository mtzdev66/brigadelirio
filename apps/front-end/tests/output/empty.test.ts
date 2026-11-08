import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "node-html-parser";
import { beforeAll, describe, expect, it } from "vitest";

const dist = resolve("dist-empty");

const readPage = async (path: string) =>
	parse(await readFile(resolve(dist, path), "utf8"));

const normalize = (value: string | undefined): string =>
	(value ?? "")
		.replace(/\u00a0/g, " ")
		.replace(/\s+/g, " ")
		.trim();

const EMPTY_MESSAGE =
	"Nenhum produto disponível no momento. Volte em breve para conhecer nossos doces.";

beforeAll(async () => {
	try {
		await access(resolve(dist, "index.html"));
	} catch {
		throw new Error(
			"The empty static output is missing. Run `pnpm build:test:empty` before the output tests.",
		);
	}
});

describe("empty catalog", () => {
	it("renders an empty state instead of a broken grid", async () => {
		const root = await readPage("products/index.html");

		expect(normalize(root.querySelector("h1")?.text)).toBe(
			"Doces para todos os delírios",
		);
		expect(normalize(root.text)).toContain(EMPTY_MESSAGE);
		expect(root.querySelectorAll('a[href^="/products/"]')).toHaveLength(0);
		expect(root.querySelectorAll("main")).toHaveLength(1);
	});

	it("renders the home page with an empty featured section", async () => {
		const root = await readPage("index.html");

		expect(normalize(root.text)).toContain(EMPTY_MESSAGE);
		expect(root.querySelectorAll("main")).toHaveLength(1);
	});
});
