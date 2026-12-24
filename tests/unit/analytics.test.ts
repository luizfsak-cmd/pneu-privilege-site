import { describe, expect, it } from 'vitest';
import { sanitizeParams } from '@/lib/analytics/track';

describe('sanitizeParams (sem dados pessoais)', () => {
  it('mantém só parâmetros permitidos e valores inofensivos', () => {
    expect(sanitizeParams({ location: 'header', method: 'whatsapp', language: 'fr' })).toEqual({ location: 'header', method: 'whatsapp', language: 'fr' });
  });
  it('descarta chaves fora da lista, e-mails, telefones e valores longos', () => {
    expect(sanitizeParams({ name: 'Jean', email: 'a@b.com', location: 'a@b.com', method: '514 555 0100', page_title: 'x'.repeat(101), language: 'fr' })).toEqual({ language: 'fr' });
  });
});
