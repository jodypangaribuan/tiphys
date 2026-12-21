import { Eye, EyeOff } from 'lucide-react';
import { type FormEvent, useState } from 'react';

type AuthMode = 'signin' | 'signup';

interface LoginProps {
  onEnter: () => void;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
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
        d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z" />
    </svg>
  );
}

function HeroShipSilhouette() {
  return (
    <svg className="login-hero-mark" viewBox="4 3 32 31" aria-hidden="true">
      <defs>
        <pattern id="hero-ribs" width="1.2" height="32" patternUnits="userSpaceOnUse">
          <path fill="white" d="M0 0h.72v32H0z" />
        </pattern>
        <mask id="hero-slats">
          <rect width="40" height="40" fill="url(#hero-ribs)" />
        </mask>
        <linearGradient id="hero-shade" x1="0" y1="0" x2="0.1" y2="1">
          <stop offset="0" stopColor="#56585d" />
          <stop offset="0.65" stopColor="#3c3d41" />
          <stop offset="1" stopColor="#26272a" />
        </linearGradient>
      </defs>
      <path
        mask="url(#hero-slats)"
        fill="url(#hero-shade)"
        d="M21 4 13.6 14.2 17.9 18.5 13.6 22.8 11.6 20.8 13.9 18.5 11.9 16.5 6.5 24H21zM23.5 10V20H31zM23.5 22H32.5L34 24H23.5zM5 26.5H35L28 33H12z"
      />
    </svg>
  );
}

function GrainOverlay() {
  return (
    <svg className="login-hero-grain" aria-hidden="true">
      <filter id="tiphys-grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.82"
          numOctaves="2"
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#tiphys-grain)" />
    </svg>
  );
}

export function Login({ onEnter }: LoginProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onEnter();
  };

  return (
    <div className="login-shell">
      <section className="login-hero" aria-label="Tiphys introduction">
        <GrainOverlay />
        <HeroShipSilhouette />

        <div className="login-hero-copy">
          <h1 className="login-hero-title">
            Built in Rust because
            <br />
            my servers deserve
            <br />
            better.
          </h1>
          <p className="login-hero-sub">
            A fast, local-first terminal cockpit for SSH and SFTP.
          </p>
          <div className="login-hero-pills">
            <span className="login-hero-pill">Local-first vault</span>
            <span className="login-hero-pill">Zero vendor cloud</span>
          </div>
        </div>
      </section>

      <main className="login-auth">
        <div className="login-auth-spacer" />

        <section className="login-auth-box" aria-labelledby="login-title">
          <h2 id="login-title" className="login-auth-title">
            {mode === 'signup' ? 'Create Tiphys account' : 'Sign into Tiphys'}
          </h2>
          <p className="login-auth-sub">
            {mode === 'signup'
              ? 'Get started with your terminal cockpit.'
              : 'Welcome back, let’s get connected.'}
          </p>

          <div className="login-stack">
            <div className="login-btn-wrap">
              <span className="login-last-used">Last used</span>
              <button type="button" className="login-btn" onClick={onEnter}>
                <GitHubMark />
                <span>Continue with GitHub</span>
              </button>
            </div>

            <button type="button" className="login-btn" onClick={onEnter}>
              <GoogleMark />
              <span>Continue with Google</span>
            </button>

            <div className="login-or">or</div>

            <form className="login-cred-form" onSubmit={handleSubmit}>
              <div className="login-field">
                <label className="login-label" htmlFor="login-email">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="login-input"
                />
              </div>

              <div className="login-field">
                <label className="login-label" htmlFor="login-password">
                  Password
                </label>
                <div className="login-input-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter password"
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="login-input login-input-padded"
                  />
                  <button
                    type="button"
                    className="login-input-eye"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="login-btn-accent">
                <span>{mode === 'signup' ? 'Create account' : 'Sign in'}</span>
              </button>
            </form>
          </div>

          <p className="login-switch">
            {mode === 'signup' ? (
              <>
                Already have an account?{' '}
                <button type="button" onClick={() => setMode('signin')}>
                  Sign in
                </button>
              </>
            ) : (
              <>
                New to Tiphys?{' '}
                <button type="button" onClick={() => setMode('signup')}>
                  Sign up
                </button>
              </>
            )}
          </p>

          <p className="login-preview-note">Preview UI only. No backend auth is wired yet.</p>
        </section>

        <footer className="login-legal">
          By continuing, you agree to the <span>Terms of Use</span> and <span>Privacy Policy</span>{' '}
          applicable to Tiphys.
        </footer>
      </main>
    </div>
  );
}
