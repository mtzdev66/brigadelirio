export const SELLER_NUMBER_PATTERN = /^\d{10,15}$/;

/** Converts a displayed phone number to the digits-only form required by wa.me. */
export const normalizeSellerNumber = (raw) => (raw ?? "").replace(/\D/g, "");

/**
 * Validates the environment required by a production content build.
 *
 * Returns user-facing error messages instead of exiting so the same rules are
 * testable and reusable by fixture builds.
 */
export const validateBuildEnv = (env = process.env) => {
	const errors = [];

	if (
		!SELLER_NUMBER_PATTERN.test(
			normalizeSellerNumber(env.PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER),
		)
	) {
		errors.push(
			"PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER must contain a business phone number with 10 to 15 digits (country code included).",
		);
	}

	if (!env.PUBLIC_SANITY_PROJECT_ID) {
		errors.push(
			"PUBLIC_SANITY_PROJECT_ID is required for the Sanity content build.",
		);
	}

	if (!env.PUBLIC_SANITY_DATASET) {
		errors.push(
			"PUBLIC_SANITY_DATASET is required for the Sanity content build.",
		);
	}

	return errors;
};
