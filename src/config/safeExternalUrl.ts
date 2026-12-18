/**
 * Tests whether a value is an absolute HTTP(S) URL.
 *
 * Only absolute `http:`/`https:` URLs are accepted so malformed or non-HTTP
 * values cannot reach browser-facing URLs such as `href` attributes or
 * configuration endpoints.
 *
 * @param {string | undefined} value - Candidate URL from configuration.
 * @returns {boolean} `true` when the value is an absolute HTTP(S) URL.
 */
export const isAbsoluteHttpUrl = (value: string | undefined): boolean => {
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
