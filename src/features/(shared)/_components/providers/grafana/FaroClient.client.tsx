'use client';
import { useEffect } from 'react';
import { initFaro } from './initFaro';

interface FaroClientProps {
	/** Grafana Faro collector URL, validated from `FARO_URL` on the server. */
	url: string;
}

/**
 * React component responsible for initializing the Faro SDK on the client side.
 *
 * This component uses the `useEffect` hook to ensure that the Faro SDK is initialized
 * only once when the component is mounted. The initialization is performed by calling
 * the `initFaro` function, which sets up application monitoring and tracing.
 *
 * USE THIS COMPONENT ONLY ONCE IN THE APPLICATION, PREFERABLY IN THE ROOT LAYOUT.
 * The collector URL is passed as a prop by `FaroClientServer`, so the browser
 * bundle never reads `process.env`.
 *
 * @param {FaroClientProps} props - Faro client inputs.
 * @param {string} props.url - Validated Grafana Faro collector URL.
 * @returns {null} This component does not render any UI.
 */
export const FaroClient = ({ url }: FaroClientProps) => {
	useEffect(() => {
		// Initialize the Faro SDK when the component is mounted.
		initFaro(url);
	}, [url]);

	return null;
};
