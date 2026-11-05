interface PageHeadingProps {
	eyebrow: string;
	title: string;
	description: string;
}

const PageHeading = ({ eyebrow, title, description }: PageHeadingProps) => {
	return (
		<div className="mx-auto max-w-3xl text-center">
			<p className="text-xs font-semibold uppercase tracking-[0.2em] text-blush-600">
				{eyebrow}
			</p>
			<h1 className="mt-3 font-display text-4xl font-bold text-cocoa-900 sm:text-6xl">
				{title}
			</h1>
			<p className="mx-auto mt-5 max-w-2xl leading-relaxed text-cocoa-700 sm:text-lg">
				{description}
			</p>
		</div>
	);
};

export default PageHeading;
