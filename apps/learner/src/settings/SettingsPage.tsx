import { ScrollPage, type ScrollPageProps } from '../part/ScrollPage';

import { settingsColours as look } from './settingsLook';

type PageProps = Omit<ScrollPageProps, 'look' | 'under'> & { under?: ScrollPageProps['under'] };

/** The settings (S24) and every page behind one of their rows (WP-258), on the sky of Home. */
export function SettingsPage({ under = '/settings', ...page }: PageProps) {
  return <ScrollPage look={look} under={under} {...page} />;
}
