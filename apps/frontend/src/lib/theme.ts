// apps/frontend/src/lib/theme.ts
//
// Charte PÉGASE — bleu marine institutionnel, or et ambre, fonds gris bleuté.
//
// Les NOMS des jetons sont ceux de l'ancien thème : plus de neuf cents usages
// dans les écrans y renvoient, et ils sont sémantiques (succès, alerte,
// rejet), pas décoratifs. Seules les VALEURS changent, pour s'aligner sur
// styles.css de PÉGASE. Les mêmes valeurs existent en variables CSS
// (globals.css, préfixe --pg-) et dans la palette Tailwind (tailwind.config.js) :
// toute modification se reporte aux trois endroits.

import type { CSSProperties } from 'react';

export const T = {
  // Fonds
  bg:        '#F4F6F9',   // --bg PÉGASE
  bgCard:    '#FFFFFF',
  bgAlt:     '#EEF0F3',   // fond des jauges et pastilles neutres
  bgInput:   '#FFFFFF',

  // Bordures
  border:    '#D9DEE5',   // --line
  borderHi:  '#B8C1CC',   // --line-s

  // Textes
  text:      '#1C2430',   // --tx
  textSub:   '#55606E',   // --tx2
  textDim:   '#8A94A1',   // --tx3
  textMute:  '#B8C1CC',

  // Succès / conformité
  green:      '#2E7D4F',  // --ok
  greenLight: '#3B9663',
  greenBg:    '#E3F2E8',  // --ok-bg
  greenBorder:'#A9D8BD',

  // Rejet / blocage
  red:       '#B3261E',   // --bad
  redLight:  '#D2453C',
  redBg:     '#FCE8E6',   // --bad-bg
  redBorder: '#EBA8A2',

  // Attente / alerte
  amber:      '#8A5A00',  // --warn (texte lisible sur fond clair)
  amberLight: '#F2A900',  // --amber (aplats, jauges)
  amberBg:    '#FFF4D6',  // --amberbg
  amberBorder:'#F0D58A',

  // Bleu marine — couleur d'action et d'identité
  blue:      '#1E2761',   // --navy
  blueLight: '#2F3D8F',
  blueBg:    '#E8EDF8',   // --info-bg
  blueBorder:'#CADCFC',   // --ice

  // Identité PÉGASE
  navy:      '#1E2761',
  navyDeep:  '#141A42',
  gold:      '#F5D06F',   // mot-symbole et horloge du bandeau
  brand:     '#F2A900',   // ambre de la mention « Diffusion restreinte »

  // Typographies — polices système : le poste fonctionne sur réseau isolé,
  // sans dépendre d'un service de polices en ligne.
  mono:      "Consolas, 'Lucida Console', 'Courier New', monospace",
  display:   "Verdana, Arial, sans-serif",
  serif:     "Georgia, 'Times New Roman', serif",
  body:      "Verdana, Arial, sans-serif",
};

/** Action principale : aplat marine, texte blanc (`.btn.p` de PÉGASE). */
export const boutonPrincipal: CSSProperties = {
  background: T.navy, border: `1px solid ${T.navy}`, color: '#fff',
};
