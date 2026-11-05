import { getScrollBehavior } from "./get-scroll-behavior";

export const handleBackToTop = () => {
	window.scrollTo({ top: 0, behavior: getScrollBehavior() });
};
