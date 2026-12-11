import { requireFaroUrl } from '@config/faro';
import { connection } from 'next/server';

import { FaroClient } from './FaroClient.client';

/**
 * Reads the required Faro collector URL from the environment and renders the client initialiser.
 *
 * `FARO_URL` is validated on the server with `requireFaroUrl`, so a missing or
 * malformed value fails the render instead of silently dropping telemetry (the
 * instrumentation hook already exits the process at start-up). `connection()`
 * keeps the read at request time and opts the route out of static prerendering,
 * so `next build` never needs the runtime environment. The validated value is
 * passed to the client component as a prop, so the browser bundle never reads
 * `process.env`.
 *
 * @returns {Promise<React.ReactElement>} The client Faro initialiser with its collector URL.
 * @throws {Error} When `FARO_URL` is missing, blank or not an absolute HTTP(S) URL.
 */
export const FaroClientServer = async () => {
	await connection();

	return <FaroClient url={requireFaroUrl(process.env.FARO_URL)} />;
};
