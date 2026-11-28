import { formatBRL } from "../utils/currency";

interface FormattedPriceProps {
	value: number | null | undefined;
	className?: string;
	variant?: "default" | "small" | "large";
}

const FormattedPrice = ({
	value,
	className = "",
	variant = "default",
}: FormattedPriceProps) => {
	if (
		value === null ||
		value === undefined ||
		Number.isNaN(value) ||
		!Number.isFinite(value)
	) {
		return <span className={`${className} text-gray-500`}>Sob consulta</span>;
	}

	const isSmall = variant === "small";
	const sizeClass = isSmall
		? "text-lg font-semibold"
		: "text-2xl font-semibold";
	const subSizeClass = isSmall
		? "text-xs font-semibold"
		: "text-sm font-semibold";

	return (
		<span className={className}>
			{formatBRL(value).map((part, index) => {
				const isMainValue = part.type === "integer";
				return (
					<span
						key={`${part.type}-${index}`}
						className={isMainValue ? sizeClass : subSizeClass}
					>
						{part.value}
					</span>
				);
			})}
		</span>
	);
};

export default FormattedPrice;
