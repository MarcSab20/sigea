import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { api } from '@/lib/api';
import Embleme from '@/components/Embleme';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';

type Step = 'FIRST_USE' | 'CREDENTIALS' | 'MFA_SETUP' | 'BACKUP_CODES' | 'MFA_VERIFY';

// Charte PÉGASE (styles.css, bloc #login). Les noms `anthracite*` et `green*`
// sont conservés pour limiter le différentiel : ils portent désormais le
// texte PÉGASE et le marine, couleur d'action.
const C = {
  bg: '#F4F6F9', card: '#ffffff',
  anthracite: '#1C2430', anthraciteSub: '#55606E', anthraciteDim: '#8A94A1',
  green: '#1E2761', greenBg: '#E8EDF8', greenBorder: '#CADCFC',
  red: '#B3261E', redBg: '#FCE8E6', redBorder: '#EBA8A2',
  border: '#B8C1CC', input: '#ffffff',
  mono: "Consolas, 'Lucida Console', 'Courier New', monospace",
  display: "Verdana, Arial, sans-serif",
};

const PWD_MIN = 14;
const BACKUP_SECONDS = 180;

function OtpInput({ value, onChange, disabled }: {
  value: string; onChange: (v: string) => void; disabled?: boolean;
}): React.ReactElement {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.split('').concat(Array(6).fill('')).slice(0, 6);
  const handle = (i: number, v: string): void => {
    const clean = v.replace(/\D/g, '').slice(-1);
    const next = [...digits]; next[i] = clean; onChange(next.join(''));
    if (clean && i < 5) inputs.current[i + 1]?.focus();
  };
  const key = (i: number, e: React.KeyboardEvent): void => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
  };
  const paste = (e: React.ClipboardEvent): void => {
    e.preventDefault();
    const p = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    onChange(p); inputs.current[Math.min(p.length, 5)]?.focus();
  };
  return (
    <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
      {digits.map((d, i) => (
        <input key={i} ref={el => { inputs.current[i] = el; }}
          type="text" inputMode="numeric" maxLength={1} value={d} disabled={disabled}
          onChange={e => handle(i, e.target.value)} onKeyDown={e => key(i, e)}
          onPaste={paste} onFocus={e => e.target.select()}
          style={{
            width: 48, height: 56, textAlign: 'center', fontSize: 22, fontWeight: 700,
            fontFamily: C.mono, background: d ? C.greenBg : C.input,
            border: `2px solid ${d ? C.green : C.border}`, borderRadius: 8,
            color: C.anthracite, outline: 'none', fontStyle: 'normal',
            transition: 'border-color 140ms ease, background-color 140ms ease',
          }} />
      ))}
    </div>
  );
}

export default function LoginPage(): React.ReactElement {
  const navigate = useNavigate();
  const { setUser, setAccessToken } = useAuthStore();

  const [step, setStep] = useState<Step>('FIRST_USE');
  const [firstConnection, setFirstConnection] = useState(false);
  const [challengeToken, setChallengeToken] = useState('');
  const [mfaSetup, setMfaSetup] = useState<{ secret: string; qr_url: string } | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [backupCountdown, setBackupCountdown] = useState(BACKUP_SECONDS);
  const [pendingComplete, setPendingComplete] = useState<any>(null);

  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [useBackup, setUseBackup] = useState(false);
  const [backupInput, setBackupInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  useEffect(() => {
    if (step === 'MFA_SETUP' && otpCode.length === 6 && !loading) handleActivate();
    if (step === 'MFA_VERIFY' && !useBackup && otpCode.length === 6 && !loading) handleVerify();
  }, [otpCode]);

  useEffect(() => {
    if (step !== 'BACKUP_CODES') return;
    setBackupCountdown(BACKUP_SECONDS);
    const t = setInterval(() => {
      setBackupCountdown(s => {
        if (s <= 1) { clearInterval(t); finalize(pendingComplete); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [step]);

  const finalize = (data: any): void => {
    if (!data) return;
    setAccessToken(data.access_token);
    setUser(data.user);
    navigate('/', { replace: true });
  };

  const handleLogin = async (): Promise<void> => {
    if (!login || !password) { setError('Renseignez tous les champs'); return; }
    if (firstConnection && password.length < PWD_MIN) {
      setError(`Mot de passe : ${PWD_MIN} caractères minimum`); return;
    }
    setError(''); setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { login, password, first_connection: firstConnection });
      if (data.step === 'MFA_SETUP') { setChallengeToken(data.challenge_token); setMfaSetup(data.mfa_setup); setStep('MFA_SETUP'); }
      else if (data.step === 'MFA_VERIFY') { setChallengeToken(data.challenge_token); setStep('MFA_VERIFY'); }
      else finalize(data);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Authentification refusée');
    } finally { setLoading(false); }
  };

  const handleActivate = async (): Promise<void> => {
    if (otpCode.length !== 6) return;
    setError(''); setLoading(true);
    try {
      const { data } = await api.post('/auth/activate-otp', { challenge_token: challengeToken, otp_code: otpCode });
      setBackupCodes(data.backup_codes ?? []);
      setPendingComplete(data);
      setStep('BACKUP_CODES');
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Code OTP invalide'); setOtpCode('');
    } finally { setLoading(false); }
  };

  const handleVerify = async (): Promise<void> => {
    if (otpCode.length !== 6) return;
    setError(''); setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-otp', { challenge_token: challengeToken, otp_code: otpCode });
      finalize(data);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Code OTP invalide ou expiré'); setOtpCode('');
    } finally { setLoading(false); }
  };

  const handleBackup = async (): Promise<void> => {
    if (!backupInput.trim()) return;
    setError(''); setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-backup-code', { challenge_token: challengeToken, backup_code: backupInput });
      finalize(data);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? 'Code de secours invalide');
    } finally { setLoading(false); }
  };

  const reset = (): void => {
    setStep('FIRST_USE'); setOtpCode(''); setError(''); setChallengeToken('');
    setMfaSetup(null); setUseBackup(false); setBackupInput('');
  };

  const errBox = error && (
    <div style={{ padding: '10px 14px', background: C.redBg, border: `1px solid ${C.redBorder}`,
      borderRadius: 6, fontSize: 12, color: C.red, marginBottom: 16, textAlign: 'center' }}>{error}</div>
  );

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, background: 'radial-gradient(circle at 50% 35%, #2A3678 0%, #141A42 70%)' }}>

      <div style={{ width: 'min(460px, 100%)', background: C.card, borderRadius: 16,
        padding: '30px 32px 26px', boxShadow: '0 20px 60px rgba(0,0,0,.35)',
        animation: 'pgBoite 360ms cubic-bezier(0.23, 1, 0.32, 1) both' }}>

        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}><Embleme taille={104} /></div>
          <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontStyle: 'normal',
            letterSpacing: 7, fontSize: 30, color: '#1E2761', margin: '10px 0 2px' }}>PÉGASE</div>
          <div style={{ fontSize: 12, color: C.anthraciteSub, marginBottom: 4 }}>
            Planification, Embarquement, Gestion de l’Aérotransport et Suivi des Escales
          </div>
          <div style={{ fontSize: 11, color: C.anthraciteDim, letterSpacing: 1,
            textTransform: 'uppercase', fontStyle: 'normal' }}>Armée de l’Air · Diffusion restreinte</div>
        </div>

        <div key={step} style={{ animation: 'pgPage 220ms cubic-bezier(0.23, 1, 0.32, 1) both',
          borderTop: '1px solid #D9DEE5', paddingTop: 20 }}>

          {step === 'FIRST_USE' && (
            <>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.anthracite, marginBottom: 6 }}>
                Vérification d'accès
              </div>
              <div style={{ fontSize: 13, color: C.anthraciteSub, marginBottom: 22, lineHeight: 1.6 }}>
                Est-ce votre première connexion sur cet appareil / ce poste ?
              </div>
              {/*
                Hiérarchie visuelle voulue : le cas COURANT (« ce n'est pas ma
                première connexion ») est l'action principale — vert plein,
                pleine largeur, en tête. Le cas RARE et lourd de conséquences
                (enrôlement d'un nouveau facteur) est secondaire : rouge plein,
                nettement plus petit, en dessous.

                Le rouge n'est pas décoratif. Répondre « oui » par erreur
                déclenche un ré-enrôlement TOTP : l'ancien secret est remplacé,
                l'application d'authentification déjà configurée cesse de
                fonctionner, et il faut un administrateur pour rattraper. Un
                bouton d'avertissement se justifie ; un bouton neutre, non.

                `type="button"` : sans lui, un bouton placé dans un <form>
                soumet le formulaire au premier Entrée. Le composant n'a pas de
                <form> aujourd'hui, mais l'oubli se paie cher le jour où on en
                ajoute un.
              */}
              <button type="button"
                onClick={() => { setFirstConnection(false); setStep('CREDENTIALS'); }}
                style={{ width: '100%', padding: '16px', marginBottom: 14,
                  background: C.green, border: `1px solid ${C.green}`, borderRadius: 8,
                  color: '#ffffff', fontSize: 15, fontWeight: 700, cursor: 'pointer',
                  letterSpacing: '0.01em',
                  boxShadow: '0 4px 14px rgba(30,39,97,0.22)' }}>
                Non, ce n'est pas ma première connexion
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10,
                margin: '4px 0 14px' }}>
                <div style={{ flex: 1, height: 1, background: C.border }} />
                <span style={{ fontSize: 10, color: C.anthraciteDim,
                  letterSpacing: '0.14em', textTransform: 'uppercase' }}>ou</span>
                <div style={{ flex: 1, height: 1, background: C.border }} />
              </div>

              <button type="button"
                onClick={() => { setFirstConnection(true); setStep('CREDENTIALS'); }}
                style={{ display: 'block', margin: '0 auto', width: '72%',
                  padding: '10px 14px',
                  background: C.red, border: `1px solid ${C.red}`, borderRadius: 7,
                  color: '#ffffff', fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
                  letterSpacing: '0.01em' }}>
                Oui, c'est ma première connexion
              </button>

              <div style={{ fontSize: 10.5, color: C.anthraciteDim, textAlign: 'center',
                marginTop: 10, lineHeight: 1.5 }}>
                L'enrôlement remplace le secret d'authentification existant.
                Ne le choisissez que si aucune application n'est encore configurée.
              </div>
            </>
          )}

          {step === 'CREDENTIALS' && (
            <>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.anthracite, marginBottom: 4 }}>
                {firstConnection ? 'Enrôlement sécurisé' : 'Authentification'}
              </div>
              <div style={{ fontSize: 12, color: C.anthraciteDim, marginBottom: 22 }}>
                Accès réservé au personnel autorisé
              </div>
              <label style={lbl}>Identifiant</label>
              <input value={login} onChange={e => setLogin(e.target.value)} autoFocus
                placeholder="nom.prenom.base" className="pg-champ" style={inp} />
              <div style={{ height: 14 }} />
              <label style={lbl}>Mot de passe {firstConnection && <span style={{ color: C.anthraciteDim }}>(14 car. min.)</span>}</label>
              <div style={{ position: 'relative' }}>
                <input value={password} onChange={e => setPassword(e.target.value)}
                  type={showPwd ? 'text' : 'password'} placeholder="••••••••••••••"
                  onKeyDown={e => e.key === 'Enter' && handleLogin()}
                  className="pg-champ" style={{ ...inp, paddingRight: 42 }} />
                <button type="button" onClick={() => setShowPwd(v => !v)}
                  aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', color: C.anthraciteSub,
                  display: 'flex', padding: 4 }}>
                  {showPwd ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}</button>
              </div>
              <div style={{ height: 18 }} />
              {errBox}
              <button onClick={handleLogin} disabled={loading || !login || !password}
                style={btn(loading || !login || !password)}>
                {loading ? 'Vérification…' : firstConnection ? 'Démarrer l\'enrôlement →' : 'Connexion →'}
              </button>
              <button onClick={reset} style={linkBtn}>← Retour</button>
            </>
          )}

          {step === 'MFA_SETUP' && mfaSetup && (
            <>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.anthracite, marginBottom: 4 }}>Configuration de la double authentification</div>
              <div style={{ fontSize: 12, color: C.anthraciteDim, marginBottom: 16 }}>Codes renouvelés toutes les 60 secondes</div>
              <div style={{ padding: '10px 12px', background: C.greenBg, border: `1px solid ${C.greenBorder}`,
                borderRadius: 8, fontSize: 11, color: C.green, marginBottom: 16, lineHeight: 1.6 }}>
                Utilisez une application honorant la période de 60 s : <strong>FreeOTP</strong>, <strong>Aegis</strong> ou <strong>Authy</strong>.
              </div>
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <img src={mfaSetup.qr_url} alt="QR MFA" width={200} height={200}
                  style={{ border: `2px solid ${C.border}`, borderRadius: 8, padding: 8, background: '#fff' }} />
              </div>
              <details style={{ marginBottom: 16 }}>
                <summary style={{ fontSize: 11, color: C.anthraciteDim, cursor: 'pointer', textAlign: 'center' }}>
                  Saisir la clé manuellement
                </summary>
                <div style={{ marginTop: 8, padding: 10, background: C.input, borderRadius: 6,
                  textAlign: 'center', fontFamily: C.mono, fontSize: 13, fontWeight: 600,
                  color: C.anthracite, letterSpacing: '0.12em', wordBreak: 'break-all' }}>
                  {mfaSetup.secret.match(/.{1,4}/g)?.join(' ')}
                </div>
              </details>
              <div style={{ fontSize: 11, fontWeight: 600, color: C.anthraciteSub, textAlign: 'center',
                marginBottom: 12, textTransform: 'uppercase' }}>Code de confirmation</div>
              <OtpInput value={otpCode} onChange={setOtpCode} disabled={loading} />
              <div style={{ height: 16 }} />
              {errBox}
              <button onClick={handleActivate} disabled={loading || otpCode.length !== 6}
                style={btn(loading || otpCode.length !== 6)}>
                {loading ? 'Activation…' : '✓ Activer'}
              </button>
              <button onClick={reset} style={linkBtn}>← Annuler</button>
            </>
          )}

          {step === 'BACKUP_CODES' && (
            <>
              <div style={{ fontSize: 16, fontWeight: 700, color: C.red, marginBottom: 6 }}>⚠ Codes de secours</div>
              <div style={{ padding: '12px 14px', background: C.redBg, border: `1px solid ${C.redBorder}`,
                borderRadius: 8, fontSize: 12, color: C.red, marginBottom: 16, lineHeight: 1.6 }}>
                Ces deux codes ne seront affichés qu'une seule et unique fois. Notez-les immédiatement
                et conservez-les en lieu sûr. Ils ne seront plus jamais affichés.
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {backupCodes.map((c, i) => (
                  <div key={i} style={{ padding: '12px 16px', background: C.input,
                    border: `1px dashed ${C.anthraciteDim}`, borderRadius: 6, textAlign: 'center',
                    fontFamily: C.mono, fontSize: 17, fontWeight: 600, letterSpacing: '0.1em',
                    color: C.anthracite }}>{c}</div>
                ))}
              </div>
              <div style={{ textAlign: 'center', fontSize: 12, color: C.anthraciteDim, marginBottom: 16 }}>
                Disparition automatique dans <strong style={{ color: C.red }}>{backupCountdown}s</strong>
              </div>
              <button onClick={() => finalize(pendingComplete)} style={btn(false)}>
                J'ai noté mes codes — Continuer
              </button>
            </>
          )}

          {step === 'MFA_VERIFY' && (
            <>
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <LockKeyhole size={30} color="#1E2761" strokeWidth={1.6} aria-hidden style={{ marginBottom: 8 }} />
                <div style={{ fontSize: 16, fontWeight: 700, color: C.anthracite }}>Vérification MFA</div>
                <div style={{ fontSize: 12, color: C.anthraciteDim, marginTop: 4 }}>
                  {useBackup ? 'Saisissez un code de secours' : 'Code à 6 chiffres (valide 60 s)'}
                </div>
              </div>
              {!useBackup ? (
                <OtpInput value={otpCode} onChange={setOtpCode} disabled={loading} />
              ) : (
                <input value={backupInput} onChange={e => setBackupInput(e.target.value.toUpperCase())}
                  placeholder="XXXXX-XXXXX-XXXXX-XXXXX" className="pg-champ" style={{ ...inp, textAlign: 'center',
                    fontFamily: C.mono, letterSpacing: '0.1em' }} />
              )}
              <div style={{ height: 16 }} />
              {errBox}
              <button onClick={useBackup ? handleBackup : handleVerify}
                disabled={loading || (!useBackup && otpCode.length !== 6) || (useBackup && !backupInput)}
                style={btn(loading || (!useBackup && otpCode.length !== 6) || (useBackup && !backupInput))}>
                {loading ? 'Vérification…' : '→ Accéder'}
              </button>
              <button onClick={() => { setUseBackup(v => !v); setError(''); setOtpCode(''); setBackupInput(''); }}
                style={linkBtn}>
                {useBackup ? 'Utiliser le code OTP' : 'Utiliser un code de secours'}
              </button>
              <button onClick={reset} style={{ ...linkBtn, marginTop: 4 }}>← Autre compte</button>
            </>
          )}
        </div>
        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 10.5, color: C.anthraciteDim }}>
          PÉGASE v1.0 · FAC/DSIC · Journalisation immuable SHA-256
        </div>
      </div>
    </div>
  );

  // styles inline réutilisés
}

const lbl: React.CSSProperties = { display: 'block', textAlign: 'left', fontSize: 12,
  color: '#55606E', marginBottom: 4 };
// `pg-champ` (globals.css) porte la bordure de focus marine.
const inp: React.CSSProperties = { width: '100%', padding: '9px 11px', background: '#fff',
  border: '1px solid #B8C1CC', borderRadius: 8, color: '#1C2430', fontSize: 14,
  outline: 'none' };
const btn = (disabled: boolean): React.CSSProperties => ({ width: '100%', padding: '11px',
  background: disabled ? '#B8C1CC' : '#1E2761', border: 'none', borderRadius: 8, color: '#fff',
  fontSize: 15, fontWeight: 700, cursor: disabled ? 'not-allowed' : 'pointer',
  transition: 'background-color 140ms ease, transform 140ms cubic-bezier(0.23, 1, 0.32, 1)' });
const linkBtn: React.CSSProperties = { width: '100%', padding: '10px', marginTop: 10,
  background: 'transparent', border: 'none', color: '#55606E', fontSize: 13, cursor: 'pointer' };