import { Fragment, type ReactNode } from 'react';

/**
 * Renderiza o texto rico do conteúdo (somente <b>, <b class="code"> e <a href="https://...">), sem dangerouslySetInnerHTML.
 * O conteúdo é validado por Zod (schemas.ts) antes de chegar aqui.
 */
export function RichText({ html }: { html: string }) {
  const tokens = html.split(/(<\/?(?:b|a)\b[^>]*>)/g);
  type Node = { tag: 'root' | 'b' | 'a'; props: Record<string, string>; kids: ReactNode[] };
  const root: Node = { tag: 'root', props: {}, kids: [] };
  const stack: Node[] = [root];
  let key = 0;
  const top = () => stack[stack.length - 1]!;
  const build = (n: Node): ReactNode => {
    const k = key++;
    if (n.tag === 'b') return n.props.class === 'code' ? <b key={k} className="code">{n.kids}</b> : <b key={k}>{n.kids}</b>;
    return (
      <a key={k} href={n.props.href} target="_blank" rel="noopener noreferrer">
        {n.kids}
      </a>
    );
  };
  for (const t of tokens) {
    if (!t) continue;
    const open = t.match(/^<(b|a)\b([^>]*)>$/);
    const close = t.match(/^<\/(b|a)>$/);
    if (open) {
      const props: Record<string, string> = {};
      for (const m of (open[2] ?? '').matchAll(/(\w+)="([^"]*)"/g)) props[m[1]!] = m[2]!;
      stack.push({ tag: open[1] as 'b' | 'a', props, kids: [] });
    } else if (close && stack.length > 1) {
      const n = stack.pop()!;
      top().kids.push(build(n));
    } else {
      top().kids.push(<Fragment key={key++}>{decode(t)}</Fragment>);
    }
  }
  return <>{root.kids}</>;
}

function decode(s: string) {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, '\u00a0');
}
