import { isAbsoluteHttpUrl } from './safeExternalUrl';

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
