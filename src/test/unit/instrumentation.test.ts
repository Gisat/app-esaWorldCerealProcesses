import { register } from '../../instrumentation';

const ENV_KEYS = [
	'NEXT_RUNTIME',
	'NEXT_PHASE',
	'FARO_URL',
	'INSTANCE_WARNING_HIDDEN',
	'INSTANCE_WARNING_LINK',
] as const;

describe('instrumentation register', () => {
	let savedEnv: Record<string, string | undefined>;
	let exitSpy: jest.SpyInstance;
	let errorSpy: jest.SpyInstance;

	beforeEach(() => {
		savedEnv = {};
		for (const key of ENV_KEYS) {
			savedEnv[key] = process.env[key];
			delete process.env[key];
		}
		process.env.NEXT_RUNTIME = 'nodejs';
		process.env.FARO_URL = 'https://faro.example.test/collect/app-key';
		process.env.INSTANCE_WARNING_HIDDEN = 'false';
		process.env.INSTANCE_WARNING_LINK = 'https://example.com';
		exitSpy = jest.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
		errorSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
	});

	afterEach(() => {
		exitSpy.mockRestore();
		errorSpy.mockRestore();
		for (const key of ENV_KEYS) {
			if (savedEnv[key] === undefined) {
				delete process.env[key];
			} else {
				process.env[key] = savedEnv[key];
			}
		}
	});

	it('exits when the instance warning is enabled with an invalid link', async () => {
		process.env.INSTANCE_WARNING_LINK = 'javascript:alert(1)';

		await register();

		expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('INSTANCE_WARNING_LINK'));
		expect(exitSpy).toHaveBeenCalledWith(1);
	});

	it('does not exit when the warning is hidden with an invalid link', async () => {
		process.env.INSTANCE_WARNING_HIDDEN = 'true';
		process.env.INSTANCE_WARNING_LINK = 'javascript:alert(1)';

		await register();

		expect(exitSpy).not.toHaveBeenCalled();
	});

	it('does not run during the production build phase', async () => {
		process.env.NEXT_PHASE = 'phase-production-build';
		process.env.INSTANCE_WARNING_LINK = 'javascript:alert(1)';

		await register();

		expect(exitSpy).not.toHaveBeenCalled();
	});
});
