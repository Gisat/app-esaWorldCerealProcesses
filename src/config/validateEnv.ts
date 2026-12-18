import { requireFaroUrl } from './faro';
import { assertInstanceWarningLink } from './instanceWarning';

/**
 * Validates the runtime environment before the server accepts requests.
 *
 * Called from the Node.js branch of `register()` in `src/instrumentation.ts`.
 * A missing or malformed `FARO_URL`, or an unsafe `INSTANCE_WARNING_LINK` while
 * the instance warning is enabled, logs the validator's message and exits the
 * process, so a misconfigured deployment fails fast instead of serving
 * requests that cannot work.
 *
 * @returns {void}
 */
export const validateRequiredEnv = (): void => {
	try {
		requireFaroUrl(process.env.FARO_URL);
		assertInstanceWarningLink(process.env.INSTANCE_WARNING_HIDDEN, process.env.INSTANCE_WARNING_LINK);
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exit(1);
	}
};
