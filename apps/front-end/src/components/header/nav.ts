import { withBase } from "../../utils/paths";
import { getScrollBehavior } from "../utils/get-scroll-behavior";

export type ActiveNav = "inicio" | "destaques" | "produtos" | "historia";

export const LINKS = [
	{ id: "inicio", label: "Início", href: withBase("/") },
	{ id: "destaques", label: "Destaques", href: withBase("/#featured") },
	{ id: "produtos", label: "Produtos", href: withBase("/products") },
	{ id: "historia", label: "Nossa história", href: withBase("/#aboutUs") },
] as const satisfies readonly { id: ActiveNav; label: string; href: string }[];

const SECTION_IDS: Partial<Record<ActiveNav, string>> = {
	destaques: "featured",
	historia: "aboutUs",
};

const SCROLL_OFFSET = 96;

const normalizePathname = (pathname: string): string =>
	pathname.replace(/\/+$/, "");

/** Route-derived nav item. Safe to call on the server so SSR and hydration agree. */
export const getRouteActiveNav = (pathname: string): ActiveNav =>
	normalizePathname(pathname) === "" ? "inicio" : "produtos";

export const isHomePage = (): boolean =>
	normalizePathname(window.location.pathname) === "";

export const getActiveNav = (): ActiveNav => {
	if (!isHomePage()) return "produtos";

	// last section may never reach the offset when it's at the page bottom
	const isAtBottom =
		window.scrollY > 0 &&
		window.innerHeight + window.scrollY >= document.body.scrollHeight - 2;
	if (isAtBottom) return "historia";

	const getSectionTop = (id: string) =>
		document.getElementById(id)?.getBoundingClientRect().top;

	const aboutTop = getSectionTop("aboutUs");
	if (aboutTop !== undefined && aboutTop <= SCROLL_OFFSET) return "historia";

	const featuredTop = getSectionTop("featured");
	if (featuredTop !== undefined && featuredTop <= SCROLL_OFFSET)
		return "destaques";

	return "inicio";
};

/** Returns true if it handled the scroll (home page, same-page target). */
export const scrollToNav = (id: ActiveNav): boolean => {
	if (!isHomePage() || id === "produtos") return false;

	if (id === "inicio") {
		window.scrollTo({ top: 0, behavior: getScrollBehavior() });
		return true;
	}

	const sectionId = SECTION_IDS[id];

	if (!sectionId) return false;

	document
		.getElementById(sectionId)
		?.scrollIntoView({ behavior: getScrollBehavior() });
	return true;
};
