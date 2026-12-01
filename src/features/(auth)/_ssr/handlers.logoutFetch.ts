import { UsedHeaderNames } from "@gisatcz/ptr-be-core/node";
import { UsedAuthCookies } from "@features/(shared)/ssr/ssr-auth/enums.auth";

interface LogoutFetchProps {
    identityServiceUrl: string,
    browserCookies: any,
}

/**
 * Fetch from API handler to backend service with session ID included in cookies
 * @param props - Configuration properties for the logout fetch
 * @param props.identityServiceUrl - Base URL of the identity service
 * @param props.browserCookies - Cookies from the browser request (Next.js ReadonlyRequestCookies)
 * @returns Promise that resolves when the notification is sent
 */
export const fetchLogoutNotification = async (
    props: LogoutFetchProps
): Promise<void> => {

    const { browserCookies, identityServiceUrl } = props;

    // get session cookie from browser
    const sessionCookie = (browserCookies as any).get(UsedAuthCookies.SESSION_ID);

    if (!sessionCookie)
        console.warn("Logout: Missing SID from browser");

    //prepare logout URL
    const logoutUrl = `${identityServiceUrl}/oid/logout`;

    // prepare body for session exchange
    const body = {
        [UsedHeaderNames.Sid]: sessionCookie?.value
    }

    // make notify POST request to backend for session exchange
    try {
        const response = await fetch(
            logoutUrl,
            {
                method: "POST",
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(body),
            }
        )

        if (!response.ok)
            console.warn("Logout: Backend logout failed");
    } catch (error: any) {
        console.warn(`Logout: Backend logout failed: ${error["message"]}`);
    }

};
