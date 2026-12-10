/**
 * Next.js instrumentation hook. `register` runs once when a server instance is
 * created and must complete before the server is ready to handle requests. A
 * missing or malformed `FARO_URL` is fatal at server start: the process exits
 * instead of serving an instance that cannot report monitoring. It does not run
 * during `next build`, so image builds do not need the runtime environment.
 *
 * @returns {Promise<void>} Resolves once the runtime environment is validated.
 */
export async function register(): Promise<void> {
	if (process.env.NEXT_RUNTIME === 'nodejs') {
		const { requireFaroUrl } = await import('@config/faro');

		try {
			requireFaroUrl(process.env.FARO_URL);
		} catch (error) {
			console.error(error instanceof Error ? error.message : error);
			process.exit(1);
		}
	}
}
