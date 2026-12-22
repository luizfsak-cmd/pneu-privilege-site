import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { LOCALES, LOCALE_META, isLocale } from '@/types';
import { money, kmText } from '@/lib/calculator';
import { getUi, getTerms, getPrivacy } from '@/lib/content';

describe('4 idiomas', () => {
  it('lista e metadados', () => {
    expect(LOCALES).toEqual(['fr', 'en', 'pt', 'es']);
    expect(['pt', 'es', 'xx'].map(isLocale)).toEqual([true, true, false]);
    expect(LOCALES.map((l) => LOCALE_META[l].htmlLang)).toEqual(['fr-CA', 'en-CA', 'pt-BR', 'es']);
  });
  it('paridade de conteúdo (números, tags, marcadores, links)', () => {
    expect(() => execFileSync('python3', ['scripts/i18n-tool.py', 'check'], { stdio: 'pipe' })).not.toThrow();
  });
  it('money() não altera valores', () => {
    expect(LOCALES.map((l) => money(8500, l))).toEqual(['85,00 $', '$85.00', '$85,00', '$85.00']);
    expect(money(-1234, 'pt')).toBe('−$12,34');
    expect(kmText(8.5, 'pt')).toBe('8,5');
    expect(kmText(8.5, 'es')).toBe('8.5');
  });
  it('getUi resolve todas as chaves nos 4 idiomas', () => {
    for (const l of LOCALES) { const ui = getUi(l); expect(ui('home')).toBeTruthy(); expect(ui('footer.terms')).toBeTruthy(); }
  });
  it('termos e privacidade completos', () => {
    for (const l of LOCALES) for (const sec of [...getTerms().sections, ...getPrivacy().sections]) { expect(sec.h[l]).toBeTruthy(); sec.p.forEach((p) => expect(p[l]).toBeTruthy()); }
  });
});
