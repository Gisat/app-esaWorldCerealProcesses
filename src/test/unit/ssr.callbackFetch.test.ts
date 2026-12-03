import { fetchExchangeTokensForSessionId } from '@features/(shared)/ssr/ssr-auth/ssr.callbackFetch';
import type { OpenidResultBundle } from '@features/(shared)/ssr/ssr-auth/ssr.openid';

const EXCHANGE_URL = 'https://identity.test/sessions/exchange/tokens';

const bundle: OpenidResultBundle = {
	access_token: 'access-token',
	refresh_token: 'refresh-token',
	id_token: 'id-token',
	client_id: 'client-id',
	issuer_url: 'https://issuer.test',
};

const stubFetch = (headerSid: string | null, body: unknown) => {
	const fetchMock = jest.fn().mockResolvedValue({
		ok: true,
		status: 200,
		headers: { get: (name: string) => (name === 'sid' ? headerSid : null) },
		json: jest.fn().mockResolvedValue(body),
	});

	global.fetch = fetchMock as unknown as typeof fetch;

	return fetchMock;
};

describe('fetchExchangeTokensForSessionId', () => {
	const originalFetch = global.fetch;

	afterEach(() => {
		global.fetch = originalFetch;
		jest.restoreAllMocks();
	});

	it('prefers the sid response header over the body fields', async () => {
		stubFetch('header-sid', { session_id: 'body-sid' });

		await expect(fetchExchangeTokensForSessionId(EXCHANGE_URL, bundle)).resolves.toEqual({
			sessionId: 'header-sid',
		});
	});

	it('falls back to the nested or flat body session_id during the token-exchange rollout', async () => {
		stubFetch(null, { session: { session_id: 'nested-body-sid' } });

		await expect(fetchExchangeTokensForSessionId(EXCHANGE_URL, bundle)).resolves.toEqual({
			sessionId: 'nested-body-sid',
		});

		stubFetch(null, { session_id: 'flat-body-sid' });

		await expect(fetchExchangeTokensForSessionId(EXCHANGE_URL, bundle)).resolves.toEqual({
			sessionId: 'flat-body-sid',
		});
	});
});
