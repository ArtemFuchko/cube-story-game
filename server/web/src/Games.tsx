/** Two games keep their stats on this server: this one under /stats, TINY HAVOC under stats.<name> (see ../../Caddyfile).
 *  The bar over both dashboards leads from one to the other. */
export default function Games() {
  return (
    <nav className="games" aria-label="Ігри">
      <a href="/stats" aria-current="page">🧊 Кубічні історії</a>
      <a href={`https://stats.${location.hostname}/`}>🏎️ TINY HAVOC</a>
    </nav>
  );
}
