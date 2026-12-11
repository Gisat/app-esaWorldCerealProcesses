export enum ErrorBehavior {
	SSR = 'ssr',
	FE = 'frontend',
	BE = 'backend',
}

export enum HttpStatusCode {
	OK = 200,
	BAD_REQUEST = 400,
	UNAUTHORIZED = 401,
	INTERNAL_SERVER_ERROR = 500,
}

export class BaseHttpError extends Error {
	readonly status: number | HttpStatusCode;
	readonly behavior: ErrorBehavior;

	constructor(message: string, status: number, behavior: ErrorBehavior) {
		super(message);
		this.status = status;
		this.behavior = behavior;
	}
}

export type HandledRouteError = {
	message: string;
	status: number;
};

export const handleRouteError = (error: unknown): HandledRouteError => {
	if (error instanceof BaseHttpError) {
		return { message: error.message, status: error.status };
	}

	return {
		message: error instanceof Error ? error.message : String(error),
		status: HttpStatusCode.INTERNAL_SERVER_ERROR,
	};
};
