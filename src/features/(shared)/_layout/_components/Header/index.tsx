'use client';
import { useEffect } from 'react';
import EsaLogo from '@features/(processes)/_components/EsaLogo';
import { AppShellHeader, Button } from '@mantine/core';
import { IconLogout, IconUser } from '@tabler/icons-react';
import './style.css';
import Title from './Title';
import useSWR from 'swr';
import { swrFetcher } from '@features/(shared)/_logic/utils';
import { faro } from '@grafana/faro-web-sdk';

export const Header = () => {
	const { data: userInfoValue, error, isLoading } = useSWR('/api/auth/user-info', swrFetcher);

	useEffect(() => {
		if (!error) return;

		faro.api?.pushError(error instanceof Error ? error : new Error(String(error)), {
			context: { message: 'Error fetching user info' },
		});
	}, [error]);

	if (isLoading) return null;

	return (
		<AppShellHeader className="worldCereal-Header-shell">
			<div className="worldCereal-Header">
				<Title />
				<div className="worldCereal-Header-tools">
					<EsaLogo className="worldCereal-Header-esaLogo" />
					{!userInfoValue?.email ? (
						<Button
							className="worldCereal-Button"
							autoContrast
							leftSection={<IconUser size={14} />}
							size="sm"
							component="a"
							href="/api/auth/iam"
						>
							Login/Sign up
						</Button>
					) : (
						<>
							<span className="worldCereal-Header-email">{userInfoValue?.email ?? 'unknown'}</span>
							<Button
								leftSection={<IconLogout size={14} />}
								className="worldCereal-Button is-secondary is-ghost"
								size="sm"
								component="a"
								variant="outline"
								href="/api/auth/logout"
							>
								Logout
							</Button>
						</>
					)}
				</div>
			</div>
		</AppShellHeader>
	);
};
