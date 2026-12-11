// apps/frontend/src/components/Embleme.tsx
//
// Emblème PÉGASE : disque marine cerclé d'or, trois ailes et une étoile.
// Tracé repris tel quel de l'application de référence (app.js, constante LOGO).
//
// Identifiant de dégradé propre à chaque instance (useId) : deux emblèmes
// partageant le même id, l'aile du second disparaît dès que le premier est
// masqué — le navigateur résout `url(#or)` vers le premier élément du document.

import React, { useId } from 'react';

interface Props {
  taille?: number;
  className?: string;
  /** Libellé lu par les lecteurs d'écran. Vide → décoratif. */
  libelle?: string;
}

export default function Embleme({ taille = 38, className, libelle = 'Emblème PÉGASE' }: Props): React.ReactElement {
  const id = `pg-or-${useId().replace(/:/g, '')}`;
  const or = `url(#${id})`;
  return (
    <svg viewBox="0 0 120 120" width={taille} height={taille} className={className}
         xmlns="http://www.w3.org/2000/svg"
         role={libelle ? 'img' : undefined} aria-label={libelle || undefined} aria-hidden={libelle ? undefined : true}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7DC8A" />
          <stop offset="1" stopColor="#C9961E" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="57" fill="#1E2761" stroke={or} strokeWidth="3" />
      <circle cx="60" cy="60" r="49" fill="none" stroke="#F2C14E" strokeOpacity=".45" strokeWidth="1" />
      <path d="M28 82 C44 60 66 44 98 30 C82 48 64 62 44 86 Z" fill={or} />
      <path d="M34 88 C52 72 72 60 100 52 C84 64 66 76 48 92 Z" fill={or} opacity=".82" />
      <path d="M42 93 C58 84 76 78 98 74 C84 82 68 89 54 96 Z" fill={or} opacity=".64" />
      <path d="M44 30 l3.2 6.6 7.2 1 -5.2 5 1.3 7.1 -6.5-3.4 -6.5 3.4 1.3-7.1 -5.2-5 7.2-1 Z" fill="#F7DC8A" />
    </svg>
  );
}
