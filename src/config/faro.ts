/**
 * Tests whether a value is an absolute HTTP(S) URL.
 *
 * `FARO_URL` configures where the browser SDK posts telemetry; only absolute
 * `http:`/`https:` URLs are accepted so a malformed or non-HTTP value cannot
 * silently disable monitoring or point the collector at a non-web scheme.
 *
 * @param {string | undefined} value - Candidate URL from configuration.
 * @returns {boolean} `true` when the value is an absolute HTTP(S) URL.
 */
const isAbsoluteHttpUrl = (value: string | undefined): boolean => {
	if (!value) {
		return false;
	}

	try {
		const url = new URL(value.trim());
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
};

/**
 * Returns the configured Grafana Faro collector URL or throws when it is missing or malformed.
 *
 * `FARO_URL` is mandatory: the browser SDK posts telemetry to this endpoint, so a
 * deployment without monitoring fails loudly instead of starting silently. Only
 * absolute `http:`/`https:` URLs are accepted.
 *
 * @param {string | undefined} value - Raw `FARO_URL` value.
 * @returns {string} The trimmed, absolute HTTP(S) collector URL.
 * @throws {Error} When the value is missing, blank or not an absolute HTTP(S) URL.
 */
export const requireFaroUrl = (value: string | undefined): string => {
	const trimmed = value?.trim();
	if (!trimmed) {
		throw new Error(
			'FARO_URL is required: set it to the Grafana Faro collector URL. The application will not start without it.'
		);
	}

	if (!isAbsoluteHttpUrl(trimmed)) {
		throw new Error(
			'FARO_URL must be an absolute http(s) URL pointing at the Grafana Faro collector. The application will not start with an invalid value.'
		);
	}

	return trimmed;
};
