const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/**
 * Racine du site: redirige vers /fr/ (défaut), ou vers la langue mémorisée (pp-lang), ou vers la langue
 * du navigateur (en, pt, es). Les liens ci-dessous servent de secours sans JavaScript.
 */
export default function RootRedirect() {
  const script = `(function(){var A=['fr','en','pt','es'],l='fr';try{var s=localStorage.getItem('pp-lang');if(s&&A.indexOf(s)>-1)l=s;else{var n=((navigator.languages&&navigator.languages[0])||navigator.language||'fr').slice(0,2).toLowerCase();if(A.indexOf(n)>-1)l=n}}catch(e){}location.replace(${JSON.stringify(base)}+'/'+l+'/'+location.search+location.hash)})();`;
  return (
    <main style={{ padding: '3rem 1.25rem', textAlign: 'center' }}>
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <noscript><meta httpEquiv="refresh" content={`0;url=${base}/fr/`} /></noscript>
      <p><a href={`${base}/fr/`} lang="fr-CA">Français</a> · <a href={`${base}/en/`} lang="en-CA">English</a> · <a href={`${base}/pt/`} lang="pt-BR">Português</a> · <a href={`${base}/es/`} lang="es">Español</a></p>
    </main>
  );
}
