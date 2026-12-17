interface CartIconProps {
	className?: string;
}

const CartIcon = ({ className = "" }: CartIconProps) => {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 24 24"
			width="24"
			height="24"
			fill="currentColor"
			className={`size-5 ${className}`}
		>
			<title>Carrinho</title>
			<path d="M2 3a1 1 0 0 1 1-1h1.2a2 2 0 0 1 1.96 1.61L6.5 5H21a1 1 0 0 1 .97 1.24l-2 8A2.3 2.3 0 0 1 17.74 16H8.1a2.3 2.3 0 0 1-2.25-1.78L3.2 4H3a1 1 0 0 1-1-1Zm5 4 .85 4H17.9l1-4H7ZM8.5 18a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5Zm9 0a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5Z" />
		</svg>
	);
};

export default CartIcon;
