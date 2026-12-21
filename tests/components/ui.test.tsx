// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Accordion } from '@/components/ui/Accordion';
import { RichText } from '@/components/ui/RichText';

afterEach(cleanup);

describe('RichText', () => {
  it('renderiza <b> e <a> sem HTML bruto', () => {
    render(<p data-testid="p"><RichText html={'Texto <b>negrito</b> e <a href="https://exemplo.ca" target="_blank" rel="noopener">link</a> e <b class="code">COD</b>'} /></p>);
    expect(screen.getByText('negrito').tagName).toBe('B');
    const a = screen.getByRole('link', { name: 'link' });
    expect(a).toHaveAttribute('href', 'https://exemplo.ca'); expect(a).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(screen.getByText('COD')).toHaveClass('code');
  });
});

describe('Accordion', () => {
  it('alterna aria-expanded por clique e teclado', async () => {
    const user = userEvent.setup();
    render(<Accordion items={[{ id: 'a', q: 'Pergunta A', a: 'Resposta A' }, { id: 'b', q: 'Pergunta B', a: 'Resposta B' }]} />);
    const a = screen.getByRole('button', { name: 'Pergunta A' });
    expect(a).toHaveAttribute('aria-expanded', 'false');
    await user.click(a);
    expect(a).toHaveAttribute('aria-expanded', 'true');
    screen.getByRole('button', { name: 'Pergunta B' }).focus();
    await user.keyboard('{Enter}');
    expect(a).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Pergunta B' })).toHaveAttribute('aria-expanded', 'true');
  });
});
