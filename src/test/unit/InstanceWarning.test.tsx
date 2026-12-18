import { act, fireEvent, render, screen } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { connection } from 'next/server';
import React from 'react';

import { InstanceWarningClient } from '@features/(shared)/_components/InstanceWarning/InstanceWarning.client';
import { InstanceWarningServer } from '@features/(shared)/_components/InstanceWarning/InstanceWarning.server';

jest.mock('next/server', () => ({
	connection: jest.fn().mockResolvedValue(undefined),
}));

const STORAGE_KEY = 'ewc-instance-warning-dismissed';
const INSTANCE_WARNING_ENV_KEYS = [
	'INSTANCE_WARNING_HIDDEN',
	'INSTANCE_WARNING_COLOR',
	'INSTANCE_WARNING_TEXT',
	'INSTANCE_WARNING_LINK',
	'INSTANCE_WARNING_LINK_TEXT',
	'INSTANCE_WARNING_CONTINUE_TEXT',
] as const;

const renderServerHtml = (): string => renderToString(<InstanceWarningClient fullWindow text="DEV version" />);

const hydrateInto = (serverHtml: string): HTMLElement => {
	const container = document.createElement('div');
	container.innerHTML = serverHtml;
	document.body.appendChild(container);
	act(() => {
		hydrateRoot(container, <InstanceWarningClient fullWindow text="DEV version" />);
	});
	return container;
};

describe('InstanceWarningClient', () => {
	beforeEach(() => {
		window.sessionStorage.clear();
		document.body.innerHTML = '';
	});

	it('renders the warning when not dismissed', () => {
		render(<InstanceWarningClient fullWindow text="DEV version" />);
		expect(screen.getByText('DEV version')).toBeInTheDocument();
	});

	it('renders nothing when already dismissed in the session', () => {
		window.sessionStorage.setItem(STORAGE_KEY, 'true');
		render(<InstanceWarningClient fullWindow text="DEV version" />);
		expect(screen.queryByText('DEV version')).not.toBeInTheDocument();
	});

	it('dismisses on Continue and stays hidden across a remount', () => {
		const { unmount } = render(<InstanceWarningClient fullWindow text="DEV version" />);

		fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

		expect(screen.queryByText('DEV version')).not.toBeInTheDocument();

		unmount();
		render(<InstanceWarningClient fullWindow text="DEV version" />);
		expect(screen.queryByText('DEV version')).not.toBeInTheDocument();
	});

	it('omits the banner from server HTML', () => {
		expect(renderServerHtml()).not.toContain('DEV version');
	});

	it('shows the banner after hydration for a fresh session', () => {
		const container = hydrateInto(renderServerHtml());
		expect(container.textContent).toContain('DEV version');
	});

	it('stays hidden after hydration when dismissed in the session', () => {
		window.sessionStorage.setItem(STORAGE_KEY, 'true');
		const container = hydrateInto(renderServerHtml());
		expect(container.textContent).not.toContain('DEV version');
	});
});

describe('InstanceWarningServer', () => {
	let savedEnv: Record<string, string | undefined>;

	beforeEach(() => {
		window.sessionStorage.clear();
		document.body.innerHTML = '';
		jest.clearAllMocks();
		savedEnv = {};
		for (const key of INSTANCE_WARNING_ENV_KEYS) {
			savedEnv[key] = process.env[key];
			delete process.env[key];
		}
	});

	afterEach(() => {
		for (const key of INSTANCE_WARNING_ENV_KEYS) {
			if (savedEnv[key] === undefined) {
				delete process.env[key];
			} else {
				process.env[key] = savedEnv[key];
			}
		}
	});

	it('returns nothing when INSTANCE_WARNING_HIDDEN is true', async () => {
		process.env.INSTANCE_WARNING_HIDDEN = 'true';

		await expect(InstanceWarningServer()).resolves.toBeNull();
		expect(connection).toHaveBeenCalledTimes(1);
	});

	it('ignores an invalid link when the warning is hidden', async () => {
		process.env.INSTANCE_WARNING_HIDDEN = 'true';
		process.env.INSTANCE_WARNING_LINK = 'javascript:alert(1)';

		await expect(InstanceWarningServer()).resolves.toBeNull();
	});

	it('throws when enabled with an invalid link', async () => {
		process.env.INSTANCE_WARNING_LINK = 'javascript:alert(1)';

		await expect(InstanceWarningServer()).rejects.toThrow(/INSTANCE_WARNING_LINK/);
	});

	it('renders the client warning with defaults when visible', async () => {
		const element = await InstanceWarningServer();

		expect(connection).toHaveBeenCalledTimes(1);
		expect(element).not.toBeNull();
		render(element!);
		expect(screen.getByRole('alertdialog')).toBeInTheDocument();
		expect(screen.getByText('DEV version')).toBeInTheDocument();
	});

	it('passes configured environment values to the client warning', async () => {
		process.env.INSTANCE_WARNING_COLOR = '#123456';
		process.env.INSTANCE_WARNING_TEXT = 'Staging warning';
		process.env.INSTANCE_WARNING_LINK = 'https://example.com';
		process.env.INSTANCE_WARNING_LINK_TEXT = 'Go production';
		process.env.INSTANCE_WARNING_CONTINUE_TEXT = 'Proceed';

		const element = await InstanceWarningServer();
		render(element!);

		expect(screen.getByText('Staging warning')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Go production' })).toHaveAttribute('href', 'https://example.com');
		expect(screen.getByRole('button', { name: 'Proceed' })).toBeInTheDocument();
	});

	it('renders the trimmed link when INSTANCE_WARNING_LINK is padded', async () => {
		process.env.INSTANCE_WARNING_LINK = ' \u00a0https://example.com ';

		const element = await InstanceWarningServer();
		render(element!);

		expect(screen.getByRole('link', { name: 'Open production' })).toHaveAttribute('href', 'https://example.com');
	});
});
