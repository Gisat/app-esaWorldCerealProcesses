import { faro, getWebInstrumentations, initializeFaro, isInternalFaroOnGlobalObject } from '@grafana/faro-web-sdk';
import { TracingInstrumentation } from '@grafana/faro-web-tracing';

/**
 * Initializes the Faro SDK for application monitoring and tracing.
 *
 * The collector URL comes from the required `FARO_URL` environment variable; the
 * server component validates it and passes it down, so this module never reads
 * `process.env`. Initialization is idempotent: when the SDK is already
 * initialized (for example after a React strict-mode effect replay) the
 * existing singleton is returned.
 *
 * @param {string} url - Grafana Faro collector URL, validated from `FARO_URL`.
 * @returns {typeof faro} The initialized Faro singleton.
 */
export function initFaro(url: string) {
	if (isInternalFaroOnGlobalObject()) {
		return faro;
	}

	initializeFaro({
		// The URL of the Faro collector to which telemetry data will be sent.
		url,

		// Application metadata for identification in the monitoring system.
		app: {
			name: 'app-esaWorldCerealProcesses',
		},

		// List of instrumentations to enable for capturing telemetry data.
		instrumentations: [
			// Mandatory, omits default instrumentations otherwise.
			...getWebInstrumentations(),

			// Tracing package to get end-to-end visibility for HTTP requests.
			new TracingInstrumentation(),
		],
	});

	return faro;
}
