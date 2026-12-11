import { BaseHttpError, ErrorBehavior, HttpStatusCode, handleRouteError } from '@features/(shared)/_utils/httpErrors';

describe('BaseHttpError', () => {
	it('stores message, status, and behavior', () => {
		const error = new BaseHttpError('Missing session', HttpStatusCode.UNAUTHORIZED, ErrorBehavior.BE);

		expect(error).toBeInstanceOf(Error);
		expect(error.message).toBe('Missing session');
		expect(error.status).toBe(401);
		expect(error.behavior).toBe('backend');
	});
});

describe('handleRouteError', () => {
	it('returns the status and message of a BaseHttpError', () => {
		const error = new BaseHttpError('Invalid input', HttpStatusCode.BAD_REQUEST, ErrorBehavior.SSR);

		expect(handleRouteError(error)).toEqual({ message: 'Invalid input', status: 400 });
	});

	it('returns 500 for a generic Error', () => {
		expect(handleRouteError(new Error('Unexpected'))).toEqual({ message: 'Unexpected', status: 500 });
	});

	it('returns 500 and stringifies non-Error values', () => {
		expect(handleRouteError('boom')).toEqual({ message: 'boom', status: 500 });
	});
});
