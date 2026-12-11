// apps/frontend/src/app/App.tsx
//
// ═══════════════════════════════════════════════════════════════════════════
// CE QUI CHANGE
// ═══════════════════════════════════════════════════════════════════════════
// • /validations disparaît : le circuit de validation du manifeste n'existe
//   plus, il vit dans /listes.
// • /manifestes n'est plus réservé au chef d'escale — ce rôle est supprimé.
//   L'écran devient celui du commandant de bord et de la lecture.
// • /scops et /listes apparaissent.
//
// Rappel qui mérite d'être relu à chaque modification de ce fichier : ces
// gardes de rôle NE FONT QUE masquer des écrans. Le vrai contrôle est côté
// serveur, où chaque route porte sa propre liste de rôles et où le
// cloisonnement base/RMIA est appliqué en SQL. Ne relâchez jamais l'un en
// comptant sur l'autre.

import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import LandingPage from './landing/LandingPage';
import LoginPage from './auth/LoginPage';
import DashboardPage from './dashboard/DashboardPage';
import ManifestesPage from './manifestes/ManifestesPage';
import VolsPage from './vols/VolsPage';
import ScopsPage from './scops/ScopsPage';
import ListesPage from './listes/ListesPage';
import ListeDetailPage from './listes/ListeDetailPage';
import CemaaPage from './cemaa/CemaaPage';
import MagePage from './mage/MagePage';
import ExploitationPage from './exploitation/ExploitationPage';
import ArchivesPage from './archives/ArchivesPage';
import AdminPage from './admin/AdminPage';
import Layout from '@/components/Layout';
import ProfilePage from './profile/ProfilePage';
import PotentialitesPage from './potentialites/PotentialitesPage';

/**
 * Coque des écrans authentifiés — route de mise en page, montée une seule
 * fois pour toute la session (voir Layout.tsx).
 *
 * Racine à double visage : sans session, « / » est la vitrine publique ; tout
 * autre chemin renvoie à la connexion.
 */
function Coque(): React.ReactElement {
  const { user } = useAuthStore();
  const { pathname } = useLocation();
  if (!user) return pathname === '/' ? <LandingPage /> : <Navigate to="/login" replace />;
  return <Layout />;
}

/** Garde d'écran par rôle. N'autorise rien : masque seulement (voir en-tête). */
function Role(
  { roles, children }: { roles: string[]; children: React.ReactNode },
): React.ReactElement {
  const { user } = useAuthStore();
  if (!user || !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App(): React.ReactElement {
  return (
    <Routes>
      {/* ── Public ── */}
      <Route path="/accueil" element={<LandingPage />} />
      <Route path="/login"   element={<LoginPage />} />

      <Route element={<Coque />}>
        <Route index element={<DashboardPage />} />

        {/* ── Planification et diffusion ── */}
        <Route path="vols/*" element={<VolsPage />} />
        <Route path="scops"  element={<Role roles={['scops', 'admin']}><ScopsPage /></Role>} />

        {/*
          Listes : ouvert à tous les rôles du circuit. Le serveur ne renvoie que
          les listes du périmètre de l'appelant — un écran vide est la réponse
          correcte pour quelqu'un qui n'a rien à traiter, et il vaut mieux qu'une
          redirection silencieuse qu'on prend pour une panne.
        */}
        <Route path="listes"     element={<ListesPage />} />
        <Route path="listes/:id" element={<ListeDetailPage />} />
        <Route path="potentialites" element={<Role roles={['sec_adj_air']}><PotentialitesPage /></Role>} />

        {/* ── Manifestes : lecture, et discrimination finale du COMBORD ── */}
        <Route path="manifestes/*" element={<ManifestesPage />} />

        {/*
          Deux espaces d'autorité centrale, strictement cloisonnés : chaque garde
          ne nomme QU'UN rôle, en miroir du cloisonnement des clés de chiffrement
          côté service.
        */}
        <Route path="cemaa/*" element={<Role roles={['cemaa']}><CemaaPage /></Role>} />
        <Route path="mage/*"  element={<Role roles={['mage']}><MagePage /></Role>} />

        <Route path="exploitation" element={
          <Role roles={['admin', 'combase', 'comgmo', 'comsecbase', 'comea', 'scops', 'cemaa', 'mage']}>
            <ExploitationPage />
          </Role>
        } />

        {/* Archives : ouvert à tous, cloisonné par base et RMIA côté serveur. */}
        <Route path="archives" element={<ArchivesPage />} />

        <Route path="admin/*" element={<Role roles={['admin']}><AdminPage /></Role>} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
