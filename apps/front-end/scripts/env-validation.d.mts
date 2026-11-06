export const SELLER_NUMBER_PATTERN: RegExp;
export function normalizeSellerNumber(raw: string | undefined): string;
export function validateBuildEnv(
	env?: Record<string, string | undefined>,
): string[];
