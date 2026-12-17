import { withBase } from "../utils/paths";
import BrigadelirioLogo from "./utils/BrigadelirioLogo";
import { handleBackToTop } from "./utils/handle-back-to-top";

interface FooterProps {
	isBackToTopVisible?: boolean;
}

const Footer = ({ isBackToTopVisible = false }: FooterProps) => {
	return (
		<footer className="bg-cocoa-900 px-5 py-12 text-center sm:px-8">
			<a href={withBase("/")} className="inline-flex items-center gap-2.5">
				<BrigadelirioLogo />
				<span className="text-2xl font-bold text-blush-100">Brigadelirio</span>
			</a>
			<nav
				aria-label="Navegação do rodapé"
				className="mt-7 flex flex-wrap justify-center gap-6"
			>
				<a
					href={withBase("/")}
					className="text-sm font-semibold text-blush-200 hover:text-white"
				>
					Início
				</a>
				<a
					href={withBase("/products")}
					className="text-sm font-semibold text-blush-200 hover:text-white"
				>
					Produtos
				</a>
			</nav>
			<p className="mt-2 text-xs text-blush-200/65">
				© {new Date().getFullYear()} Brigadelirio
			</p>
			<p className="mt-2 text-xs text-blush-200/65">
				<a target="_blank" rel="noopener" href="https://github.com/TiagoVeneza">
					Feito com carinho por Tiago Veneza
				</a>
			</p>
			<button
				type="button"
				aria-label="Voltar ao topo"
				onClick={handleBackToTop}
				className={`fixed bottom-5 right-5 z-40 flex size-12 items-center justify-center rounded-full [corner-shape:squircle] border border-white/15 bg-cocoa-900/90 text-blush-100 shadow-lg backdrop-blur-md transition duration-300 hover:-translate-y-0.5 hover:bg-cocoa-800 focus-visible:translate-y-0 ${
					isBackToTopVisible
						? "pointer-events-auto translate-y-0 opacity-100"
						: "pointer-events-none translate-y-3 opacity-0"
				}`}
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2"
					className="size-5"
				>
					<path
						d="M12 19V5m-6 6 6-6 6 6"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			</button>
		</footer>
	);
};

export default Footer;
