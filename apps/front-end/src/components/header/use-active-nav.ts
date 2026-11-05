import { useEffect, useRef, useState } from "react";
import { type ActiveNav, getActiveNav, isHomePage } from "./nav";

const LOCK_FALLBACK_MS = 1000;

export const useActiveNav = (initialActiveNav: ActiveNav = "inicio") => {
	// Keep the first render identical to the server output to avoid hydration
	// mismatches; the effect below then syncs the scroll-derived value.
	const [activeNav, setActiveNav] = useState<ActiveNav>(initialActiveNav);

	// while a click-initiated scroll runs, ignore scroll-derived updates
	const lockRef = useRef<ActiveNav | null>(null);
	const unlockTimerRef = useRef(0);

	useEffect(() => {
		let frameId = 0;

		const update = () => {
			const current = getActiveNav();
			if (lockRef.current) {
				if (current === lockRef.current) lockRef.current = null; // arrived
				return;
			}
			setActiveNav(current);
		};

		const unlock = () => {
			lockRef.current = null;
			update();
		};

		const schedule = () => {
			if (frameId) return;
			frameId = requestAnimationFrame(() => {
				frameId = 0;
				update();
			});
		};

		update();
		window.addEventListener("scroll", schedule, { passive: true });
		window.addEventListener("scrollend", unlock);
		window.addEventListener("resize", schedule);
		window.addEventListener("hashchange", schedule);

		return () => {
			cancelAnimationFrame(frameId);
			clearTimeout(unlockTimerRef.current);
			window.removeEventListener("scroll", schedule);
			window.removeEventListener("scrollend", unlock);
			window.removeEventListener("resize", schedule);
			window.removeEventListener("hashchange", schedule);
		};
	}, []);

	/** Call on click: sets the item immediately and locks scroll updates. */
	function select(id: ActiveNav) {
		setActiveNav(id);

		if (id !== "produtos" && isHomePage()) {
			lockRef.current = id;
			clearTimeout(unlockTimerRef.current);
			// fallback for browsers without `scrollend` (older Safari)
			unlockTimerRef.current = window.setTimeout(() => {
				lockRef.current = null;
			}, LOCK_FALLBACK_MS);
		}
	}

	return { activeNav, select };
};
