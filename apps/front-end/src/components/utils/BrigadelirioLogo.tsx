const BrigadelirioLogo = () => {
	return (
		<span
			aria-hidden="true"
			className="flex size-9 items-center justify-center rounded-full [corner-shape:squircle] bg-blush-200 text-cocoa-800"
		>
			<svg
				viewBox="0 0 40 40"
				fill="none"
				className="size-6"
				aria-label="brigadelirio logo"
			>
				<path
					d="M11 22c0-6 4-11 9-11s9 5 9 11c0 5-4 8-9 8s-9-3-9-8Z"
					fill="currentColor"
				/>
				<path
					d="M14 14c3 3 9 3 12 0"
					stroke="white"
					strokeWidth="2"
					strokeLinecap="round"
				/>
				<circle cx="16" cy="20" r="1.2" fill="white" />
				<circle cx="22" cy="17" r="1.2" fill="white" />
				<circle cx="25" cy="23" r="1.2" fill="white" />
			</svg>
		</span>
	);
};

export default BrigadelirioLogo;
