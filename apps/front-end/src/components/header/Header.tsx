import { type CSSProperties, type MouseEvent, useState } from "react";
import { withBase } from "../../utils/paths";
import BrigadelirioLogo from "../utils/BrigadelirioLogo";
import { LINKS, scrollToNav } from "./nav";
import { useActiveNav } from "./use-active-nav";

type NavLink = (typeof LINKS)[number];

interface HeaderProps {
	activeNav?: NavLink["id"];
	headerFade?: number;
}

const Header = ({
	activeNav: initialActiveNav = "inicio",
	headerFade = 0,
}: HeaderProps) => {
	const [isOpen, setIsOpen] = useState(false);
	const { activeNav, select } = useActiveNav(initialActiveNav);
	const activeIndex = LINKS.findIndex((link) => link.id === activeNav);

	function handleLink(event: MouseEvent<HTMLAnchorElement>, link: NavLink) {
		setIsOpen(false);
		select(link.id);
		if (scrollToNav(link.id)) event.preventDefault();
	}

	return (
		<header className="fixed inset-x-0 top-0 z-50 border-b border-blush-200/60">
			<div
				aria-hidden="true"
				className="absolute inset-0 bg-cream-50 backdrop-blur-md transition-opacity duration-300"
				style={{ opacity: 0.94 - headerFade * 0.28 }}
			/>
			<div className="relative mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8">
				<a
					href={withBase("/")}
					className="flex items-center gap-2.5"
					onClick={() => setIsOpen(false)}
				>
					<BrigadelirioLogo />
					<span className="text-xl font-bold text-cocoa-900 sm:text-2xl">
						Brigadelirio
					</span>
				</a>

				<nav
					aria-label="Navegação principal"
					className="nav-pill relative hidden grid-cols-4 items-center gap-1 rounded-full  bg-cocoa-900 p-1 md:grid"
					data-active={activeIndex}
					style={{ "--i": activeIndex } as CSSProperties}
				>
					<span
						aria-hidden="true"
						className="nav-pill__indicator absolute inset-y-1 rounded-full  bg-blush-100 shadow-lit"
					/>
					{LINKS.map((link) => (
						<a
							key={link.id}
							href={link.href}
							onClick={(event) => handleLink(event, link)}
							aria-current={activeNav === link.id ? "page" : undefined}
							className={`relative z-10 rounded-full [corner-shape:squircle] px-5 py-2 text-center text-sm font-medium transition-colors active:shadow-pressed duration-300 ${
								activeNav === link.id
									? "text-cocoa-900"
									: "text-blush-100 hover:text-white"
							}`}
						>
							{link.label}
						</a>
					))}
				</nav>

				<a
					href={withBase("/products")}
					className="hidden rounded-full [corner-shape:squircle] bg-cocoa-900/90 border-t-white/20 p-5 text-sm font-semibold text-white shadow-lit active:shadow-pressed transition hover:bg-cocoa-800 backdrop-blur-sm md:inline-flex"
				>
					Fazer pedido
				</a>

				<button
					type="button"
					aria-expanded={isOpen}
					aria-controls="menu-mobile"
					aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
					onClick={() => setIsOpen((value) => !value)}
					className="flex size-11 flex-col items-center justify-center gap-1.5 rounded-full [corner-shape:squircle] md:hidden shadow-lit active:shadow-pressed"
				>
					<span
						className={`h-0.5 w-5 bg-cocoa-900 transition ${
							isOpen ? "translate-y-2 rotate-45" : ""
						}`}
					/>
					<span
						className={`h-0.5 w-5 bg-cocoa-900 transition ${
							isOpen ? "opacity-0" : ""
						}`}
					/>
					<span
						className={`h-0.5 w-5 bg-cocoa-900 transition ${
							isOpen ? "-translate-y-2 -rotate-45" : ""
						}`}
					/>
				</button>
			</div>

			{isOpen && (
				<nav
					id="menu-mobile"
					aria-label="Navegação para celular"
					className="relative border-t border-blush-200 bg-cream-50 px-5 py-5 shadow-lg md:hidden"
				>
					<div className="flex flex-col gap-1">
						{LINKS.map((link) => (
							<a
								key={link.id}
								href={link.href}
								onClick={(event) => handleLink(event, link)}
								aria-current={activeNav === link.id ? "page" : undefined}
								className={`rounded-xl [corner-shape:squircle] px-3 py-3 font-medium shadow-lit active:shadow-pressed transition-colors transition-shadow ${
									activeNav === link.id
										? "bg-blush-100 text-cocoa-900"
										: "text-cocoa-800 hover:bg-blush-50"
								}`}
							>
								{link.label}
							</a>
						))}
						<a
							href={withBase("/products")}
							onClick={() => setIsOpen(false)}
							className="mt-3 inline-flex justify-center rounded-full [corner-shape:squircle] bg-cocoa-900/90 border-t-white/20 px-5 py-3 text-sm font-semibold text-white shadow-lit active:shadow-pressed transition-shadow backdrop-blur-sm"
						>
							Fazer pedido
						</a>
					</div>
				</nav>
			)}
		</header>
	);
};

export default Header;
