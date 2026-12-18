/**
 * Next.js instrumentation hook. `register` runs once when a server instance is
 * created and must complete before the server is ready to handle requests. A
 * missing or malformed `FARO_URL`, or an invalid `INSTANCE_WARNING_LINK` while
 * the instance warning is enabled, is fatal at server start: the process exits
 * instead of serving a misconfigured instance. The hook returns early during
 * `next build`, so image builds do not need the runtime environment.
 *
 * The Node-only validation lives in a separate module so the Edge compilation
 * of this file does not pull in `process.exit`.
 *
 * @returns {Promise<void>} Resolves once the runtime environment is validated.
 */
export async function register(): Promise<void> {
	if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NEXT_PHASE === 'phase-production-build') {
		return;
	}

	const { validateRequiredEnv } = await import('@config/validateEnv');

	validateRequiredEnv();
}
