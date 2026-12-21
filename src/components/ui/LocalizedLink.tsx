import Link from 'next/link';
import type { ComponentProps } from 'react';
import { localizedPath } from '@/lib/i18n/paths';
import type { Locale } from '@/types';

type Props = Omit<ComponentProps<typeof Link>, 'href'> & { locale: Locale; href: string };

/** Link interno que prefixa o idioma ('/tarifs' -> '/fr/tarifs/'). O basePath é tratado pelo Next. */
export function LocalizedLink({ locale, href, ...rest }: Props) {
  return <Link href={localizedPath(locale, href)} {...rest} />;
}
