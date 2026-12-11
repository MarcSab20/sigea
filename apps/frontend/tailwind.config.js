// apps/frontend/tailwind.config.js
//
// En JavaScript et non en TypeScript : chargé par PostCSS, hors de la chaîne
// Vite, donc sans transpilation disponible.
//
// `content` est relatif au répertoire d'exécution. Les deux chemins couvrent
// les deux cas : `npx vite` depuis apps/frontend, et `nx build frontend`
// depuis la racine du dépôt. Un seul des deux correspondra, l'autre est sans
// effet — c'est moins fragile que de dépendre du répertoire courant.
//
// ── Charte PÉGASE ──
// Les échelles utilisées par les écrans (slate, blue, amber, red, emerald)
// sont REDÉFINIES sur la palette PÉGASE plutôt que remplacées classe par
// classe : `bg-blue-700` reste l'action principale, mais elle est désormais
// marine. Les valeurs pivots reprennent styles.css (commentées) ; les
// intermédiaires sont interpolées. Garder alignées avec src/lib/theme.ts.

const marine = {
  50:  '#E8EDF8',   // --info-bg
  100: '#CADCFC',   // --ice
  200: '#B3C4EE',
  300: '#8EA0D6',
  400: '#6F80C0',
  500: '#4A5AA6',
  600: '#2F3D8F',
  700: '#1E2761',   // --navy
  800: '#161D4A',
  900: '#0F1533',
  950: '#0A0E24',
};

const vert = {
  50:  '#F1F9F3',
  100: '#E3F2E8',   // --ok-bg
  200: '#A9D8BD',
  300: '#7CC29B',
  400: '#56AC7A',
  500: '#3B9663',
  600: '#2E7D4F',   // --ok
  700: '#256640',
  800: '#1C4F31',
  900: '#143824',
  950: '#0B2016',
};

module.exports = {
  content: [
    './src/**/*.{ts,tsx}',
    './apps/frontend/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1E2761',
        cemaa:   '#B3261E',
        or:      '#F5D06F',
        slate: {
          50:  '#F7F8FA',
          100: '#EEF0F3',
          200: '#D9DEE5',   // --line
          300: '#B8C1CC',   // --line-s
          400: '#8A94A1',   // --tx3
          500: '#55606E',   // --tx2
          600: '#465160',
          700: '#353F4D',
          800: '#252E3B',
          900: '#1C2430',   // --tx
          950: '#11161E',
        },
        blue: marine,
        indigo: marine,
        amber: {
          50:  '#FFF9E8',
          100: '#FFF4D6',   // --amberbg
          200: '#F0D58A',
          300: '#F7C23A',
          400: '#F2A900',   // --amber
          500: '#E0A100',
          600: '#B57F00',
          700: '#8A5A00',   // --warn
          800: '#6E4800',
          900: '#523500',
          950: '#2E1E00',
        },
        red: {
          50:  '#FDF3F2',
          100: '#FCE8E6',   // --bad-bg
          200: '#EBA8A2',
          300: '#E07A72',
          400: '#D2453C',
          500: '#C2352C',
          600: '#B3261E',   // --bad
          700: '#931F18',
          800: '#741812',
          900: '#56120E',
          950: '#300A08',
        },
        emerald: vert,
        green: vert,
      },
      fontFamily: {
        sans:  ['Verdana', 'Arial', 'sans-serif'],
        serif: ['Georgia', '"Times New Roman"', 'serif'],
        mono:  ['Consolas', '"Lucida Console"', '"Courier New"', 'monospace'],
      },
      transitionTimingFunction: {
        sortie: 'cubic-bezier(0.23, 1, 0.32, 1)',
      },
    },
  },
  plugins: [],
};
