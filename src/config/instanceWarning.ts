import { isAbsoluteHttpUrl } from './safeExternalUrl';

/**
 * Validates the optional instance-warning production link.
 *
 * The warning is enabled unless `INSTANCE_WARNING_HIDDEN` is `true`. When it is
 * enabled, `INSTANCE_WARNING_LINK` is rendered into an `href`, so a
 * `javascript:` or `data:` value would execute in the app origin. An invalid
 * value is fatal instead of being silently dropped, so the deployment fails
 * loudly and the misconfiguration is obvious.
 *
 * @param {string | undefined} hidden - Raw `INSTANCE_WARNING_HIDDEN` value.
 * @param {string | undefined} link - Raw `INSTANCE_WARNING_LINK` value.
 * @returns {string | undefined} The trimmed link, or `undefined` when hidden or no/blank link is set.
 * @throws {Error} When the warning is enabled and a non-blank link is set but not an absolute HTTP(S) URL.
 */
export const assertInstanceWarningLink = (hidden: string | undefined, link: string | undefined): string | undefined => {
	if (hidden === 'true' || !link || !link.trim()) {
		return undefined;
	}

	const trimmed = link.trim();
	if (!isAbsoluteHttpUrl(trimmed)) {
		throw new Error(
			'INSTANCE_WARNING_LINK must be an absolute http(s) URL when the instance warning is enabled. The application will not start with an unsafe link.'
		);
	}

	return trimmed;
};
