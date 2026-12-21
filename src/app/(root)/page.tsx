const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Racine du site: redirige vers /fr/ (défaut) ou /en/ selon le choix mémorisé ou la langue du navigateur. */
export default function RootRedirect() {
  const script = `(function(){var l='fr';try{var s=localStorage.getItem('pp-lang');if(s==='fr'||s==='en')l=s;else if((navigator.language||'fr').slice(0,2)==='en')l='en'}catch(e){}location.replace(${JSON.stringify(base)}+'/'+l+'/'+location.search+location.hash)})();`;
  return (
    <main style={{ padding: '3rem 1.25rem', textAlign: 'center' }}>
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <noscript><meta httpEquiv="refresh" content={`0;url=${base}/fr/`} /></noscript>
      <p><a href={`${base}/fr/`}>Français</a> · <a href={`${base}/en/`}>English</a></p>
    </main>
  );
}
