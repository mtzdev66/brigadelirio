interface ArrowIconProps {
	direction?: "left" | "right";
}

const ArrowIcon = ({ direction = "right" }: ArrowIconProps) => {
	return (
		<svg
			aria-hidden="true"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.8"
			className={`size-4 ${direction === "left" ? "rotate-180" : ""}`}
		>
			<path
				d="M5 12h14M13 6l6 6-6 6"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
};

export default ArrowIcon;
