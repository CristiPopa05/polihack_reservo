import { useState } from 'react';
import { Lock, Mail, Moon, Sparkles, Sun, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function LoginScreen({ onLogin, darkMode, onToggleDarkMode, onShowToast }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [register, setRegister] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;
    setError('');
    setPending(true);
    try { await onLogin({ email: identifier.trim(), password, name: name.trim(), register }); }
    catch (failure) { setError(failure.message); }
    finally { setPending(false); }
  };

  return (
    <div className="flex min-h-full flex-col bg-background">
      {/* Playtomic-inspired vibrant Teal-Blue Hero with Lime-Yellow highlight */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0D9488] via-[#0E7C9E] to-[#2563EB] px-6 pt-6 pb-14 text-[#FDFCFB]">
        {/* Subtle decorative court geometry */}
        <svg
          viewBox="0 0 360 220"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-6 h-52 w-72 opacity-15"
        >
          <rect x="16" y="16" width="328" height="188" rx="28" stroke="#FDFCFB" strokeWidth="6" />
          <line x1="180" y1="16" x2="180" y2="204" stroke="#FDFCFB" strokeWidth="5" />
          <circle cx="180" cy="110" r="38" stroke="#FDFCFB" strokeWidth="5" />
        </svg>

        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-[#D9F99D] text-[#113130] shadow-[0_4px_0_rgba(17,49,48,0.28)]">
              <svg viewBox="0 0 48 48" fill="none" className="size-7" aria-hidden="true">
                <rect x="6" y="10" width="36" height="28" rx="7" stroke="currentColor" strokeWidth="3.6" />
                <line x1="24" y1="10" x2="24" y2="38" stroke="currentColor" strokeWidth="3.2" />
                <circle cx="24" cy="24" r="5.5" stroke="currentColor" strokeWidth="3.2" />
                <circle cx="37" cy="12" r="5.5" fill="#F97316" />
              </svg>
            </div>
            <div>
              <span className="text-2xl font-extrabold leading-none tracking-tight text-[#FDFCFB]">
                Reservo
              </span>
              <p className="mt-0.5 text-[11px] font-bold text-[#D9F99D]">Cluj-Napoca</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Comută pe Light Mode' : 'Comută pe Dark Mode'}
            className="flex size-10 items-center justify-center rounded-2xl bg-[#FDFCFB]/15 text-[#FDFCFB] backdrop-blur-sm hover:bg-[#FDFCFB]/25 cursor-pointer transition-colors"
          >
            {darkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>

        <div className="relative z-10 mt-7 flex flex-col gap-2.5">
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#D9F99D] px-3 py-1 text-xs font-extrabold text-[#14302E]">
            <Zap className="size-3.5 fill-current" />
            Fotbal • Padel • Tenis • Baschet
          </div>
          <h1 className="max-w-[300px] text-[28px] font-extrabold leading-[1.12] tracking-tight text-[#FDFCFB]">
            Găsește terenuri și jucători lângă tine
          </h1>
          <p className="max-w-[310px] text-sm font-medium leading-relaxed text-[#E6F4F7]">
            Rezervi fără telefoane, împarți plata automat cu echipa și ocupi rapid locuri libere.
          </p>
        </div>
      </div>

      {/* Overlapping Tactile Login Card */}
      <div className="relative z-20 -mt-7 flex flex-1 flex-col justify-between px-5 pb-7">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 shadow-[0_14px_34px_rgba(24,32,44,0.10)]"
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-extrabold text-foreground">
              {register ? 'Creează-ți contul' : 'Bine ai revenit!'}
            </h2>
            <p className="text-xs font-medium text-muted-foreground">
              {register ? 'Un singur cont pentru toate terenurile tale.' : 'Intră în cont pentru a continua.'}
            </p>
          </div>
          {register ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="register-name" className="text-xs font-extrabold text-foreground">Nume complet</label>
              <Input id="register-name" name="name" autoComplete="name" required maxLength={80}
                value={name} onChange={event => setName(event.target.value)} disabled={pending} placeholder="Numele tău" />
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-id" className="text-xs font-extrabold text-foreground">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-primary" />
              <Input
                id="login-id"
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                disabled={pending}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ex. nume@email.ro"
                className="h-13 rounded-2xl pl-11 text-sm font-semibold"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-pass" className="text-xs font-extrabold text-foreground">
                Parolă
              </label>
              <button
                type="button"
                onClick={() =>
                  onShowToast?.({
                    type: 'info',
                    title: 'Recuperarea parolei',
                    description: 'Resetarea parolei nu este încă disponibilă. Contactează echipa Reservo pentru ajutor.',
                  })
                }
                className="text-xs font-bold text-sport-blue cursor-pointer"
              >
                Ai uitat parola?
              </button>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-primary" />
              <Input
                id="login-pass"
                name="password"
                type="password"
                autoComplete={register ? 'new-password' : 'current-password'}
                required
                minLength={12}
                maxLength={128}
                disabled={pending}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Parola ta"
                className="h-13 rounded-2xl pl-11 text-sm font-semibold"
              />
            </div>
          </div>

          {register ? <p className="text-xs text-muted-foreground">Parola trebuie să aibă cel puțin 12 caractere.</p> : null}
          {error ? <p role="alert" className="rounded-xl bg-coral-soft p-3 text-sm font-semibold text-coral-soft-foreground">{error}</p> : null}

          <Button type="submit" variant="accent" size="lg" className="mt-1 w-full" disabled={pending}>
            {pending ? 'Se verifică…' : register ? 'Creează cont' : 'Intră în cont'}
          </Button>

          <button type="button" disabled={pending} className="text-sm font-bold text-sport-blue cursor-pointer disabled:opacity-50"
            onClick={() => { setRegister(value => !value); setError(''); setPassword(''); }}>
            {register ? 'Ai deja cont? Intră în cont' : 'Nu ai cont? Creează un cont'}
          </button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs font-bold text-muted-foreground">sau rapid cu</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <Button
            type="button"
            variant="outline"
            size="default"
            className="w-full"
            disabled
            aria-describedby="social-status"
          >
            <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continuă cu Google
          </Button>
          <Button type="button" variant="outline" className="w-full" disabled aria-describedby="social-status">
            Continuă cu Apple
          </Button>
          <p id="social-status" className="text-center text-xs text-muted-foreground">
            Autentificarea cu Google și Apple va fi disponibilă în curând.
          </p>
        </form>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs font-semibold text-muted-foreground">
          <Sparkles className="size-4 text-amber" />
          <span>Split payment instant • Cluj-Napoca Demo</span>
        </div>
      </div>
    </div>
  );
}
