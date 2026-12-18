import { useEffect, useState } from "react";

type ToastVariant = "success" | "error";

interface ToastProps {
	id: string;
	title: string;
	description?: string;
	variant?: ToastVariant;
	durationMs?: number;
	onDismiss?: (id: string) => void;
	index: number;
	dismissing?: boolean;
}

const TOAST_HEIGHT = 88; // px: toast height including padding
const TOAST_GAP = 8; // px: gap between stacked toasts
const VARIANT_STYLE: Record<ToastVariant, string> = {
	success: "bg-emerald-50 border-emerald-200 text-emerald-900",
	error: "bg-rose-50 border-rose-200 text-rose-900",
};

const VARIANT_ICON_LABEL: Record<ToastVariant, string> = {
	success: "Sucesso",
	error: "Erro",
};

const Toast = ({
	id,
	title,
	description,
	variant = "success",
	durationMs = 3000,
	onDismiss,
	index,
	dismissing = false,
}: ToastProps) => {
	const [entered, setEntered] = useState(false);

	// Auto-dismiss timer. Paused while exiting so we don't fire onDismiss twice.
	useEffect(() => {
		if (durationMs <= 0 || dismissing) return;
		const timer = setTimeout(() => {
			onDismiss?.(id);
		}, durationMs);
		return () => clearTimeout(timer);
	}, [id, durationMs, onDismiss, dismissing]);

	// Enter animation after mount so it works in Chromium too.
	useEffect(() => {
		const frame = requestAnimationFrame(() => setEntered(true));
		return () => cancelAnimationFrame(frame);
	}, []);

	const top = 80 + index * (TOAST_HEIGHT + TOAST_GAP);
	const isExiting = dismissing;

	const style = {
		top: `${top}px`,
		transform: isExiting ? "translateY(-4px)" : "translateY(0)",
		opacity: isExiting ? 0 : entered ? 1 : 0,
	};

	return (
		<div
			data-toast-id={id}
			role={variant === "error" ? "alert" : "status"}
			aria-live={variant === "error" ? "assertive" : "polite"}
			aria-atomic="true"
			style={style}
			className={`fixed z-50 right-4 rounded-2xl [corner-shape:squircle] border p-5 shadow-lg ${
				VARIANT_STYLE[variant]
			} flex items-start gap-3 transition-all duration-300 ease-out`}
		>
			<span className="sr-only">{VARIANT_ICON_LABEL[variant]}</span>
			<div className="flex flex-col gap-y-1">
				<p className="font-semibold">{title}</p>
				{description && <p className="text-sm">{description}</p>}
			</div>
			<button
				type="button"
				aria-label="Fechar notificação"
				onClick={() => {
					onDismiss?.(id);
				}}
				className="ml-auto shrink-0 rounded-md [corner-shape:squircle] p-1.5 text-current opacity-60 transition hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-current"
			>
				<span className="sr-only">Fechar</span>
				<svg
					width="16"
					height="16"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2.5"
					strokeLinecap="round"
					strokeLinejoin="round"
					aria-hidden="true"
				>
					<title>Fechar</title>
					<line x1="18" y1="6" x2="6" y2="18" />
					<line x1="6" y1="6" x2="18" y2="18" />
				</svg>
			</button>
		</div>
	);
};

export default Toast;
export type { ToastProps, ToastVariant };
