import { Nullable } from "@features/(shared)/_logic/types.universal";
import { ErrorBehavior } from "@gisatcz/ptr-fe-core/globals";
import { HttpStatusCode } from "@gisatcz/ptr-fe-core/globals";
import { BaseHttpError } from "@gisatcz/ptr-fe-core/globals";
import { UsedHeaderNames } from "@gisatcz/ptr-be-core/node";
import { UsedAuthCookies } from "@features/(shared)/ssr/ssr-auth/enums.auth";

// Define the interface for the properties of the fetchWithSessions function
interface FetchWithBrowserSessionProps {
  method: "GET" | "POST" | "HEAD" | "PUT" | "DELETE" | "PATCH",
  url: string,
  browserCookies: any,
  body?: any,
  headers?: any
  requireSessionId: boolean
}

// Define the interface for the response of the fetchWithSessions function
interface FetchWithSessionsResponse {
  status: number;
  backendContent: Nullable<any>;
  sessionId: Nullable<string>;
}

/**
 * Fetch from API handler to backend service with session ID included in cookies
 * @param props - Configuration properties for the session fetch
 * @param props.method - HTTP method (GET, POST, HEAD, PUT, DELETE, PATCH)
 * @param props.url - URL of target endpoint
 * @param props.browserCookies - Cookies from browser request (SPA part of Next)
 * @param props.body - Optional request body
 * @param props.headers - Optional request headers
 * @param props.requireSessionId - Whether to require a session ID
 * @returns Response object containing status, content, and potential cookie header
 */
export const fetchWithSessions = async (
  props: FetchWithBrowserSessionProps
): Promise<FetchWithSessionsResponse> => {
  const { url, browserCookies, method, body, headers } = props;
  const cookiePairs = (browserCookies as any).getAll?.() ?? [];
  const cookieHeader = cookiePairs
    .filter((cookie: any) => cookie?.name && cookie?.value)
    .map((cookie: any) => `${cookie.name}=${cookie.value}`)
    .join('; ');

  // Check if the URL is provided
  if (!url)
    throw new BaseHttpError(
      "Missing URL for session fetch",
      HttpStatusCode.INTERNAL_SERVER_ERROR,
      ErrorBehavior.SSR
    );

  // Get the session cookie from the browser cookies
  const sessionCookie = (browserCookies as any).get(UsedAuthCookies.SESSION_ID);

  // Check if the session cookie is required but missing
  if (!sessionCookie && props.requireSessionId)
    throw new BaseHttpError(
      "Missing session from browser",
      HttpStatusCode.UNAUTHORIZED,
      ErrorBehavior.BE
    );

  // Add the session id header if it exists
  const headersWithCookies = sessionCookie
    ? { ...headers, [UsedHeaderNames.Sid]: sessionCookie.value, Cookie: cookieHeader || `${UsedAuthCookies.SESSION_ID}=${sessionCookie.value}` }
    : { ...headers }

  // Make the fetch request to the backend
  const response = await fetch(
    url,
    {
      method,
      body,
      headers: headersWithCookies
    }
  )

  // Parse the response from the backend, no content for HEAD/empty responses
  let backendContent: Nullable<any> = {};
  if (method !== "HEAD" && response.status !== 204) {
    const responseText = await response.text();
    backendContent = responseText ? JSON.parse(responseText) : {};
  }

  const backendErrorMessage = typeof backendContent === 'string'
    ? backendContent
    : backendContent?.error ?? backendContent?.message ?? JSON.stringify(backendContent);

  // Check if the response is successful
  if (response.ok) {
    const sessionId = response.headers.get(UsedHeaderNames.Sid);

    // Check if the session id header is missing when a session ID is required
    if (!sessionId && props.requireSessionId) {
      console.error("Sessions Fetch: Missing session header with SID");

      throw new BaseHttpError(
        "Fetch response with new session header missing",
        HttpStatusCode.INTERNAL_SERVER_ERROR,
        ErrorBehavior.BE
      );
    }

    // Return the response status, content, and refreshed session id
    return { status: response.status, backendContent, sessionId };
  } else {
    console.error("Error in fetchWithSessions", response.status, backendContent);
    throw new BaseHttpError(backendErrorMessage, response.status, ErrorBehavior.BE);
  }
};
