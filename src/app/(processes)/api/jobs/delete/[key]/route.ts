import { fetchWithSessions } from '@features/(auth)/_ssr/handlers.sessionFetch';
import { getRequireSessionId } from '@features/(auth)/_utils/requireSessionId';
import { ErrorBehavior } from '@gisatcz/ptr-fe-core/globals';
import { handleRouteError } from '@gisatcz/ptr-fe-core/globals';
import { BaseHttpError } from '@gisatcz/ptr-fe-core/globals';
import { NextRequest, NextResponse } from 'next/server';
import { loggyError, loggyWarn } from '@gisatcz/ptr-be-core/node';
import { UsedAuthCookies } from '@features/(shared)/ssr/ssr-auth/enums.auth';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

/**
 * Handles the GET request to delete a job by key.
 *
 * @param {NextRequest} req - The incoming request object.
 * @param context - The context object containing route parameters.
 * @returns {Promise<NextResponse>} - The response object.
 */
export async function GET(req: NextRequest, context: { params: Promise<{ key: string }> }): Promise<NextResponse> {
	try {
		const secureCookie = req.nextUrl.protocol === 'https:';

		const { key } = await context.params; // Await params

		// validate inputs for safe aggregation
		if (!key) {
			loggyError('Jobs delete GET', 'Missing key value');
			throw new BaseHttpError('Missing key value', 400, ErrorBehavior.SSR);
		}

		// prepare data for the request
		const data = {
			keys: [key],
		};

		const openeoUrlPrefix = process.env.OEO_URL;

		if (!openeoUrlPrefix) {
			loggyError('Jobs delete GET', 'Missing openeo URL variable');
			throw new BaseHttpError('Missing openeo URL variable', 400, ErrorBehavior.SSR);
		}

		const url = `${openeoUrlPrefix}/openeo/jobs/delete`;

		// fetch data with sessions
		const { backendContent, sessionId } = await fetchWithSessions({
			method: 'POST',
			url,
			browserCookies: req.cookies,
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(data),
			requireSessionId: getRequireSessionId(),
		});

		const nextResponse = NextResponse.json(backendContent);

		if (sessionId) {
			nextResponse.cookies.set(UsedAuthCookies.SESSION_ID, sessionId, {
				httpOnly: true,
				secure: secureCookie,
				sameSite: 'lax',
				path: '/',
			});
		}
		return nextResponse;
	} catch (error: any) {
		loggyError('Jobs delete GET', error);
		const { message, status } = handleRouteError(error);
		const response = NextResponse.json({ error: message }, { status });

		if (status === 401) {
			loggyWarn('Unauthorized', 'User is not authorized to access the resource. Deleting session cookie.');
			response.cookies.delete(UsedAuthCookies.SESSION_ID);
		}

		return response;
	}
}
