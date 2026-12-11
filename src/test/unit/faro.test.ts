import { requireFaroUrl } from '@config/faro';

const REQUIRED_MESSAGE =
	'FARO_URL is required: set it to the Grafana Faro collector URL. The application will not start without it.';

const INVALID_MESSAGE =
	'FARO_URL must be an absolute http(s) URL pointing at the Grafana Faro collector. The application will not start with an invalid value.';

describe('requireFaroUrl', () => {
	it('returns a trimmed collector URL', () => {
		expect(requireFaroUrl(' https://faro.example.test/collect/app-key ')).toBe(
			'https://faro.example.test/collect/app-key'
		);
	});

	it('accepts an absolute http URL', () => {
		expect(requireFaroUrl('http://localhost:12347/collect/app-key')).toBe('http://localhost:12347/collect/app-key');
	});

	it('throws for undefined', () => {
		expect(() => requireFaroUrl(undefined)).toThrow(REQUIRED_MESSAGE);
	});

	it('throws for an empty string', () => {
		expect(() => requireFaroUrl('')).toThrow(REQUIRED_MESSAGE);
	});

	it('throws for a blank string', () => {
		expect(() => requireFaroUrl('   ')).toThrow(REQUIRED_MESSAGE);
	});

	it('throws for a relative URL', () => {
		expect(() => requireFaroUrl('/collect/app-key')).toThrow(INVALID_MESSAGE);
	});

	it('throws for a non-http(s) scheme', () => {
		expect(() => requireFaroUrl('javascript:alert(1)')).toThrow(INVALID_MESSAGE);
	});

	it('throws for a malformed URL', () => {
		expect(() => requireFaroUrl('not a url')).toThrow(INVALID_MESSAGE);
	});
});
