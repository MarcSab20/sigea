// apps/frontend/src/components/Layout.tsx
//
// Coque applicative PÉGASE : bandeau marine (emblème, mot-symbole, mention de
// diffusion, horloge, utilisateur), navigation latérale blanche, contenu.
//
// ── Montée UNE fois ──
// La coque est une route de mise en page (App.tsx) : elle rend <Outlet /> et
// survit aux changements d'écran. Auparavant chaque route l'enveloppait, si
// bien que toute navigation démontait et remontait bandeau, menu et horloge,
// rejouait le fondu d'entrée et perdait l'état « menu replié ».

import React, { useCallback, useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Archive, BarChart3, ChevronsLeft, ClipboardList, Landmark, LayoutDashboard,
  ListOrdered, LogOut, Menu, Plane, RadioTower, Settings, ShieldCheck, UserRound, Users,
  type LucideIcon,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { authApi } from '@/services/auth.service';
import { libelleRole } from '@/app/admin/admin.shared';
import BandeauHorsLigne from './BandeauHorsLigne';
import Embleme from './Embleme';

interface Entree {
  path: string;
  label: string;
  icon: LucideIcon;
  roles?: string[];
  espace?: 'cemaa' | 'mage';
}

const SECTIONS: Array<{ titre: string; entrees: Entree[] }> = [
  { titre: 'Pilotage', entrees: [
    { path: '/', label: 'Tableau de bord', icon: LayoutDashboard },
  ] },
  { titre: 'Planification', entrees: [
    { path: '/vols',          label: 'Vols',          icon: Plane,      roles: ['combase', 'comea', 'admin'] },
    { path: '/scops',         label: 'Diffusion',     icon: RadioTower, roles: ['scops', 'admin'] },
    { path: '/potentialites', label: 'Potentialités', icon: Users,      roles: ['sec_adj_air'] },
  ] },
  { titre: 'Circuit de visa', entrees: [
    { path: '/listes',     label: 'Listes',     icon: ListOrdered,
      roles: ['sec_adj_air', 'adj_air', 'comrmia', 'combase', 'comsecbase', 'comgmo', 'combord', 'admin'] },
    { path: '/manifestes', label: 'Manifestes', icon: ClipboardList, roles: ['combord', 'combase', 'admin'] },
  ] },
  { titre: 'Autorités', entrees: [
    { path: '/cemaa', label: 'Espace CEMAA', icon: ShieldCheck, roles: ['cemaa'], espace: 'cemaa' },
    { path: '/mage',  label: 'Espace MAGE',  icon: Landmark,    roles: ['mage'],  espace: 'mage' },
  ] },
  { titre: 'Suivi', entrees: [
    { path: '/exploitation', label: 'Exploitation', icon: BarChart3,
      roles: ['admin', 'combase', 'comsecbase', 'comgmo', 'comea', 'comrmia', 'scops', 'cemaa', 'mage'] },
    { path: '/archives', label: 'Archives', icon: Archive },
  ] },
  { titre: 'Compte', entrees: [
    { path: '/admin',   label: 'Administration', icon: Settings,  roles: ['admin'] },
    { path: '/profile', label: 'Mon profil',     icon: UserRound },
  ] },
];

const CLE_REPLI = 'pegase-nav-repliee';

/* ── Barrière d'erreur de l'écran ───────────────────────────────────────────
   Sans elle, une exception de rendu dans un seul écran démontait toute
   l'application : bandeau et menu disparaissaient, page blanche. Ici, seul le
   contenu est remplacé ; la navigation reste utilisable. Réinitialisée à
   chaque changement d'écran (clé portée par le parent). */
class BarriereEcran extends React.Component<{ children: React.ReactNode }, { erreur: Error | null }> {
  state = { erreur: null as Error | null };
  static getDerivedStateFromError(erreur: Error): { erreur: Error } { return { erreur }; }
  componentDidCatch(erreur: Error, info: React.ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error('Écran en échec', erreur, info.componentStack);
  }
  render(): React.ReactNode {
    if (!this.state.erreur) return this.props.children;
    return (
      <div className="pg-card" role="alert" style={{ borderColor: '#EBA8A2', background: '#FDF3F2', maxWidth: 640 }}>
        <b style={{ color: '#B3261E' }}>Cet écran n’a pas pu s’afficher.</b>
        <p style={{ marginTop: 6, color: '#55606E', fontSize: 12.5 }}>
          Le reste de l’application reste disponible. Rechargez la page ; si l’erreur persiste,
          signalez-la à l’administrateur avec l’heure affichée dans le bandeau.
        </p>
        <button type="button" className="pg-btn pg-btn--p" style={{ marginTop: 12 }}
                onClick={() => window.location.reload()}>Recharger</button>
      </div>
    );
  }
}

const estActive = (path: string, courant: string): boolean =>
  path === '/' ? courant === '/' : courant === path || courant.startsWith(`${path}/`);

/* ── Horloge du bandeau ─────────────────────────────────────────────────────
   Composant isolé : la mise à jour à la seconde ne re-rend que ce texte, pas
   la coque. Recalée sur la seconde pleine pour ne pas dériver. */
function Horloge(): React.ReactElement {
  const [maintenant, setMaintenant] = useState(() => new Date());
  useEffect(() => {
    let id = 0;
    const tic = (): void => {
      const d = new Date();
      setMaintenant(d);
      id = window.setTimeout(tic, 1000 - d.getMilliseconds());
    };
    id = window.setTimeout(tic, 1000 - new Date().getMilliseconds());
    return () => window.clearTimeout(id);
  }, []);
  const jour = maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const heure = maintenant.toLocaleTimeString('fr-FR');
  return (
    <time className="pg-horloge" dateTime={maintenant.toISOString()} title="Date et heure du poste">
      {jour} · {heure}
    </time>
  );
}

export default function Layout(): React.ReactElement {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuthStore();

  const [replie, setReplie] = useState<boolean>(() => {
    try { return localStorage.getItem(CLE_REPLI) === '1'; } catch { return false; }
  });
  const [ouverte, setOuverte] = useState(false);   // menu mobile

  const basculerRepli = (): void => {
    setReplie((r) => {
      try { localStorage.setItem(CLE_REPLI, r ? '0' : '1'); } catch { /* sans effet */ }
      return !r;
    });
  };

  // Le menu mobile se referme à chaque navigation, et à la touche Échap.
  useEffect(() => { setOuverte(false); }, [pathname]);
  useEffect(() => {
    if (!ouverte) return;
    const auClavier = (e: KeyboardEvent): void => { if (e.key === 'Escape') setOuverte(false); };
    document.addEventListener('keydown', auClavier);
    return () => document.removeEventListener('keydown', auClavier);
  }, [ouverte]);

  const deconnecter = useCallback((): void => {
    // Le cookie est effacé par le serveur, le profil par le store : les deux
    // ensemble, sans quoi la session resterait rétablissable.
    authApi.logout().catch(() => undefined);
    logout();
    try { localStorage.clear(); } catch { /* sans effet */ }
    navigate('/login', { replace: true });
  }, [logout, navigate]);

  const role = user?.role ?? '';
  const identite = user
    ? [[user.grade, user.nom].filter(Boolean).join(' '), libelleRole(role), user.base_id?.toUpperCase() ?? user.rmia]
        .filter(Boolean).join(' · ')
    : '';

  // Clé de la page : la PREMIÈRE section du chemin. Le fondu d'entrée se joue
  // en changeant d'écran, pas en naviguant à l'intérieur d'un même écran
  // (/vols → /vols/123 garde son état).
  const clePage = pathname.split('/')[1] || 'accueil';

  return (
    <div className="pg-shell">
      <header className="pg-bandeau">
        <button type="button" className="pg-bandeau-btn pg-menu-btn" aria-label="Ouvrir le menu"
                aria-expanded={ouverte} aria-controls="pg-nav" onClick={() => setOuverte(true)}>
          <Menu size={16} aria-hidden />
        </button>
        <Link to="/" className="pg-marque" aria-label="PÉGASE — tableau de bord">
          <Embleme libelle="" />
          <div style={{ minWidth: 0 }}>
            <b className="pg-wordmark">PÉGASE</b>
            <div className="pg-developpe">Planification, Embarquement, Gestion de l’Aérotransport et Suivi des Escales</div>
          </div>
        </Link>
        <span className="pg-tag">DIFFUSION RESTREINTE</span>
        <Horloge />
        <span className="pg-esp" />
        {identite && <span className="pg-qui" title={identite}>{identite}</span>}
        <button type="button" className="pg-bandeau-btn" onClick={deconnecter} title="Fermer la session">
          <LogOut size={14} aria-hidden /> <span className="pg-libelle-btn">Déconnexion</span>
        </button>
      </header>

      <BandeauHorsLigne />

      <div className="pg-corps">
        <div className="pg-voile" data-on={ouverte ? '1' : '0'} onClick={() => setOuverte(false)} aria-hidden />

        <nav id="pg-nav" className="pg-nav" aria-label="Navigation principale"
             data-replie={replie ? '1' : '0'} data-ouverte={ouverte ? '1' : '0'}>
          {SECTIONS.map(({ titre, entrees }) => {
            const visibles = entrees.filter((e) => !e.roles || e.roles.includes(role));
            if (visibles.length === 0) return null;
            return (
              <React.Fragment key={titre}>
                <h4>{titre}</h4>
                {visibles.map(({ path, label, icon: Icone, espace }) => {
                  const actif = estActive(path, pathname);
                  return (
                    <Link key={path} to={path} data-espace={espace}
                          aria-current={actif ? 'page' : undefined}
                          title={replie ? label : undefined}>
                      <Icone size={16} strokeWidth={1.8} aria-hidden />
                      <span className="pg-nav-libelle">{label}</span>
                    </Link>
                  );
                })}
              </React.Fragment>
            );
          })}
          <div className="pg-nav-pied">
            <button type="button" className="pg-replier" onClick={basculerRepli}
                    aria-label={replie ? 'Déplier le menu' : 'Replier le menu'}>
              <ChevronsLeft size={14} aria-hidden />
              {!replie && <span>Replier</span>}
            </button>
          </div>
        </nav>

        <div className="pg-principal">
          <main className="pg-page" key={clePage}>
            <BarriereEcran><Outlet /></BarriereEcran>
          </main>
          <footer className="pg-pied">
            <span>PÉGASE v1.0 · FAC/DSIC · Diffusion restreinte</span>
            <span>Toutes les actions sont journalisées · SHA-256</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
