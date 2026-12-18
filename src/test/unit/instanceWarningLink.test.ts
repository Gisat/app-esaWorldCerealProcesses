import { assertInstanceWarningLink } from '@config/instanceWarning';

describe('assertInstanceWarningLink', () => {
	it('does nothing when the warning is hidden', () => {
		expect(() => assertInstanceWarningLink('true', 'javascript:alert(1)')).not.toThrow();
	});

	it('does nothing when no link is configured', () => {
		expect(() => assertInstanceWarningLink(undefined, undefined)).not.toThrow();
		expect(() => assertInstanceWarningLink('false', '')).not.toThrow();
	});

	it('does nothing when the link is blank', () => {
		expect(() => assertInstanceWarningLink('false', '   ')).not.toThrow();
		expect(assertInstanceWarningLink(undefined, ' \t\n ')).toBeUndefined();
	});

	it('accepts an absolute http(s) link', () => {
		expect(() => assertInstanceWarningLink(undefined, 'https://example.com')).not.toThrow();
		expect(() => assertInstanceWarningLink('false', 'http://localhost:3000')).not.toThrow();
		expect(() => assertInstanceWarningLink(undefined, ' https://example.com ')).not.toThrow();
	});

	it('returns the trimmed link and undefined when hidden or unset', () => {
		expect(assertInstanceWarningLink(undefined, ' https://example.com ')).toBe('https://example.com');
		expect(assertInstanceWarningLink('true', 'https://example.com')).toBeUndefined();
		expect(assertInstanceWarningLink('false', undefined)).toBeUndefined();
	});

	it('throws for an unsafe or malformed link while the warning is enabled', () => {
		expect(() => assertInstanceWarningLink(undefined, 'javascript:alert(1)')).toThrow(/INSTANCE_WARNING_LINK/);
		expect(() => assertInstanceWarningLink('false', 'data:text/html,<script>alert(1)</script>')).toThrow(
			/INSTANCE_WARNING_LINK/
		);
		expect(() => assertInstanceWarningLink('false', '/relative-path')).toThrow(/INSTANCE_WARNING_LINK/);
		expect(() => assertInstanceWarningLink('false', 'not a url')).toThrow(/INSTANCE_WARNING_LINK/);
	});
});
