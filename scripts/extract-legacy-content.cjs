/* Migração única: extrai o conteúdo bilíngue do index.html legado (_legacy/) para JSON.
   Uso: node scripts/extract-legacy-content.cjs  (requer cheerio instalado: npm i --no-save cheerio) */
const fs = require('fs'); const path = require('path');
const cheerio = require('cheerio');
const html = fs.readFileSync(path.join(__dirname, '../_legacy/index.html'), 'utf8');
const $ = cheerio.load(html, { decodeEntities: false });
const out = path.join(__dirname, '../src/content/data');
const clean = s => s.replace(/\s+/g, ' ').trim();
const inner = el => clean($(el).html() || '');
// {fr,en} a partir de filhos .fr/.en diretos
const bil = (el, sel = '') => {
  const root = sel ? $(el).find(sel).first() : $(el);
  const fr = root.children('.fr').first(), en = root.children('.en').first();
  if (!fr.length || !en.length) throw new Error('bilingue ausente: ' + clean(root.html() || '').slice(0, 120));
  return { fr: inner(fr), en: inner(en) };
};
const write = (n, d) => fs.writeFileSync(path.join(out, n + '.json'), JSON.stringify(d, null, 2) + '\n');
const slug = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

// FAQ
{
  const groups = []; let cur = null;
  $('#faq .wrap').children().each((_, el) => {
    if (el.name === 'h3') { const t = bil(el); cur = { id: slug(t.en), title: t, items: [] }; groups.push(cur); }
    else if (el.name === 'details') { const q = bil($(el).find('summary')); const a = bil($(el).find('p').first()); cur.items.push({ id: slug(q.en), q, a }); }
  });
  write('faq', { groups });
  console.log('faq', groups.map(g => g.items.length));
}
// Dicas
{
  const law = $('#conseils .notice.law'), summer = $('#conseils .notice.summer');
  const data = {
    law: { title: bil(law.find('.lawtitle')), body: bil(law.find('p').not('.lawtitle').first()) },
    summer: { title: bil(summer.find('.lawtitle')), items: summer.find('ul li').map((_, li) => bil(li)).get(), footer: bil(summer.children('p').not('.lawtitle').last()) },
    tips: $('#conseils ul.tips li').map((_, li) => ({ title: { fr: inner($(li).children('b.fr')), en: inner($(li).children('b.en')) }, body: { fr: inner($(li).children('span.fr')), en: inner($(li).children('span.en')) } })).get(),
  };
  write('tips', data); console.log('tips', data.tips.length, data.summer.items.length);
}
// Vantagens
{
  const items = $('#avantages ul.adv li').map((_, li) => ({ title: { fr: inner($(li).children('b.fr')), en: inner($(li).children('b.en')) }, body: { fr: inner($(li).children('span.fr')), en: inner($(li).children('span.en')) } })).get();
  write('advantages', { items }); console.log('adv', items.length);
}
// Rabais
{
  const items = $('#rabais ul.deals li').map((_, li) => {
    const l = $(li);
    return { id: l.attr('id') || undefined, badge: clean(l.find('.n').text()), title: bil(l.find('div > b').first().parent(), 'b'), body: bil(l.find('div > span').first()) };
  }).get();
  write('discounts', { items }); console.log('deals', items.map(i => i.badge));
}
// Serviços
{
  const items = $('#services .svc article').map((_, a) => ({ title: bil($(a).find('h3')), price: bil($(a).find('.price')), body: bil($(a).children('p').not('.price').first()) })).get();
  write('services', { intro: bil($('#services .sub')), items }); console.log('svc', items.length);
}
// Club
{
  const perks = $('#club .club-perks li').map((_, li) => ({ title: bil($(li).children('b').first()), body: bil(li) })).get();
  write('club', { intro: bil($('#club .sub')), perks }); console.log('club', perks.length);
}
// Como funciona
{
  const steps = $('#reserver ol.how li').map((_, li) => bil(li)).get();
  write('how', { steps }); console.log('how', steps.length);
}
// Preços (tabela)
{
  const rows = []; let cur = null;
  $('#tarifs table.rates tbody tr').each((_, tr) => {
    const t = $(tr);
    if (t.hasClass('group')) { cur = { title: bil(t.find('th')), rows: [] }; rows.push(cur); return; }
    const label = bil(t.find('th'));
    const tds = t.children('td');
    const cell = td => { const $td = $(td); const txt = clean($td.text()); const m = txt.replace(/\s/g, '').match(/^\+?\$(\d+)$/); if (m) return { cents: parseInt(m[1], 10) * 100, plus: txt.startsWith('+') }; return { text: bil($td) }; };
    if (tds.length === 3) cur.rows.push({ label, kind: 'byCategory', values: tds.map((_, td) => cell(td)).get() });
    else cur.rows.push({ label, kind: 'single', value: cell(tds.first()) });
  });
  const notes = $('#tarifs ul.fine li').map((_, li) => bil(li)).get();
  const n = $('#tarifs .notice').first();
  const notice = { title: { fr: inner(n.children('b').first().children('.fr')) || inner(n.children('b').first().find('.fr')), en: inner(n.children('b').first().find('.en')) }, body: { fr: inner(n.children('span.fr')), en: inner(n.children('span.en')) } };
  write('pricing', { intro: bil($('#tarifs .sub')), groups: rows, notes, notice }); console.log('pricing groups', rows.map(g => g.rows.length), notes.length, JSON.stringify(notice).slice(0, 120));
}
// Textos da calculadora (objeto TX do legado) e do formulário Club
{
  const vm = require('vm');
  const a = html.indexOf('var TX={'), b = html.indexOf('function esc(s)');
  const tx = vm.runInNewContext('(' + html.slice(a + 7, b).trim().replace(/;\s*$/, '') + ')');
  write('calculator-strings', tx); console.log('TX keys', Object.keys(tx.fr).length, Object.keys(tx.en).length);
  const c = html.indexOf('var T={fr:{h:'), d = html.indexOf('function L(){return html.lang');
  const club = vm.runInNewContext('(' + html.slice(c + 6, d).trim().replace(/;\s*$/, '') + ')');
  write('club-strings', club); console.log('club keys', Object.keys(club.fr).length);
}
