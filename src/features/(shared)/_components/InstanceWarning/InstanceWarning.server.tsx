import { assertInstanceWarningLink } from '@config/instanceWarning';
import { connection } from 'next/server';

import { InstanceWarningClient } from './InstanceWarning.client';

/**
 * Props for the InstanceWarningServer component.
 *
 * @property {boolean} [fullWindow] - If true, the banner is rendered with fixed positioning across the entire viewport.
 */
interface InstanceWarningServerProps {
	/** If true, the banner is rendered with fixed positioning across the entire viewport. */
	fullWindow?: boolean;
}

// Default values for the instance warning if environment values are not available
export const DEFAULT_INSTANCE_WARNING = {
	color: '#d81b1b',
	text: 'DEV version',
	link: undefined,
	linkText: 'Open production',
	continueText: 'Continue',
};

/**
 * Server component that reads the instance environment variables and renders
 * the InstanceWarningClient component with the fetched values.
 *
 * Owns the visibility gate: renders nothing when `INSTANCE_WARNING_HIDDEN` is
 * `true`. Awaits `connection()` before reading the following environment
 * variables from `process.env`, so visibility and props are evaluated at request
 * time instead of being baked into the static shell, and no extra client
 * round-trip is needed:
 * - INSTANCE_WARNING_HIDDEN
 * - INSTANCE_WARNING_COLOR
 * - INSTANCE_WARNING_TEXT
 * - INSTANCE_WARNING_LINK
 * - INSTANCE_WARNING_LINK_TEXT
 * - INSTANCE_WARNING_CONTINUE_TEXT
 *
 * An invalid `INSTANCE_WARNING_LINK` is fatal while the warning is enabled, so
 * an unsafe scheme can never reach the rendered `href`.
 *
 * @param {InstanceWarningServerProps} [props] - Component props.
 * @returns {Promise<React.ReactElement | null>} The client warning component, or `null` when hidden.
 * @throws {Error} When the warning is enabled and `INSTANCE_WARNING_LINK` is not an absolute HTTP(S) URL.
 */
export async function InstanceWarningServer({ fullWindow = true }: InstanceWarningServerProps = {}) {
	await connection();

	const {
		INSTANCE_WARNING_HIDDEN,
		INSTANCE_WARNING_COLOR,
		INSTANCE_WARNING_TEXT,
		INSTANCE_WARNING_LINK,
		INSTANCE_WARNING_LINK_TEXT,
		INSTANCE_WARNING_CONTINUE_TEXT,
	} = process.env;

	if (INSTANCE_WARNING_HIDDEN === 'true') {
		return null;
	}

	const link = assertInstanceWarningLink(INSTANCE_WARNING_HIDDEN, INSTANCE_WARNING_LINK);

	const merged = {
		color: INSTANCE_WARNING_COLOR ?? DEFAULT_INSTANCE_WARNING.color,
		text: INSTANCE_WARNING_TEXT ?? DEFAULT_INSTANCE_WARNING.text,
		link: link ?? DEFAULT_INSTANCE_WARNING.link,
		linkText: INSTANCE_WARNING_LINK_TEXT ?? DEFAULT_INSTANCE_WARNING.linkText,
		continueText: INSTANCE_WARNING_CONTINUE_TEXT ?? DEFAULT_INSTANCE_WARNING.continueText,
	};

	return (
		<InstanceWarningClient
			color={merged.color}
			text={merged.text}
			link={merged.link}
			linkText={merged.linkText}
			continueText={merged.continueText}
			fullWindow={fullWindow}
		/>
	);
}
