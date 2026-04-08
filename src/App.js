import { useEffect, useMemo, useState } from 'react';
import './App.css';

const KERBEROS_KEY = 'modernAuthKerberos';
const OAUTH_KEY = 'modernAuthOAuth';

const getKerberosAuth = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KERBEROS_KEY)) || null;
  } catch {
    return null;
  }
};

const getOAuthAuth = () => {
  try {
    return JSON.parse(localStorage.getItem(OAUTH_KEY)) || null;
  } catch {
    return null;
  }
};

const saveKerberosAuth = (payload) => {
  sessionStorage.setItem(KERBEROS_KEY, JSON.stringify(payload));
};

const saveOAuthAuth = (payload) => {
  localStorage.setItem(OAUTH_KEY, JSON.stringify(payload));
};

const clearAuth = () => {
  sessionStorage.removeItem(KERBEROS_KEY);
  localStorage.removeItem(OAUTH_KEY);
};

const useRoute = () => {
  const [route, setRoute] = useState(window.location.pathname);

  useEffect(() => {
    const onLocationChange = () => setRoute(window.location.pathname);
    window.addEventListener('popstate', onLocationChange);
    return () => window.removeEventListener('popstate', onLocationChange);
  }, []);

  return route;
};

const navigate = (path) => {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

const formatExpiry = (timestamp) => new Date(timestamp).toLocaleTimeString();

const maskToken = (token) => {
  if (!token) return '—';
  return `${token.slice(0, 6)}••••••••${token.slice(-6)}`;
};

function App() {
  const route = useRoute();
  const [message, setMessage] = useState('');
  const [kerberosData, setKerberosData] = useState(getKerberosAuth());
  const [oauthData, setOauthData] = useState(getOAuthAuth());
  const [ticketSeconds, setTicketSeconds] = useState(0);
  const [authTab, setAuthTab] = useState('Kerberos');

  useEffect(() => {
    const stored = getKerberosAuth();
    const oauth = getOAuthAuth();
    setKerberosData(stored);
    setOauthData(oauth);
  }, [route]);

  useEffect(() => {
    if (!kerberosData?.expiry) return undefined;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((kerberosData.expiry - Date.now()) / 1000));
      setTicketSeconds(remaining);
      if (remaining <= 0) {
        clearAuth();
        setTimeout(() => {
          navigate('/login');
          setMessage('Kerberos ticket expired. Please login again.');
        }, 1200);
      }
    };

    tick();
    const handle = setInterval(tick, 500);
    return () => clearInterval(handle);
  }, [kerberosData]);

  const activeKerberos = kerberosData && kerberosData.expiry > Date.now();
  const activeOAuth = oauthData && oauthData.accessToken;

  const loginKerberos = (username, password) => {
    if (!username || !password) {
      setMessage('Please enter both username and password.');
      return;
    }
    const ticket = `TGT_${Math.random().toString(36).slice(2, 12).toUpperCase()}`;
    const expiry = Date.now() + 30 * 1000;
    const data = { authType: 'Kerberos', username, ticket, expiry, status: 'Valid' };
    saveKerberosAuth(data);
    setKerberosData(data);
    setMessage('');
    navigate('/dashboard');
  };

  const completeOAuth = (provider) => {
    const accessToken = Math.random().toString(36).slice(2, 22);
    const userEmail = provider === 'Google' ? 'jane.doe@gmail.com' : 'octocat@github.com';
    const data = { authType: 'OAuth 2.0', provider, accessToken, userEmail, createdAt: Date.now() };
    saveOAuthAuth(data);
    setOauthData(data);
    setMessage('');
    navigate('/dashboard');
  };

  const logout = () => {
    clearAuth();
    setKerberosData(null);
    setOauthData(null);
    setMessage('You have successfully logged out.');
    navigate('/login');
  };

  const routeContent = useMemo(() => {
    if (route === '/') {
      return (
        <section className="hero-page">
          <div className="hero-copy">
            <span className="eyebrow">Modern Authentication Demo</span>
            <h1>Explore Two Authentication Methods</h1>
            <p>Compare Kerberos ticket-based authentication with OAuth 2.0 provider-based flows. See how each method handles session management, token expiry, and user authentication.</p>
            <div className="hero-actions">
              <button className="btn btn-primary" onClick={() => navigate('/login')}>Try Authentication Demo</button>
              <button className="btn btn-secondary" onClick={() => window.open('https://example.com', '_blank')}>View Documentation</button>
            </div>
          </div>
          <div className="hero-grid">
            <article className="feature-card">
              <div className="feature-icon">🔒</div>
              <h2>Kerberos Authentication</h2>
              <p>Ticket-based authentication with 30-second expiry. Watch the countdown and experience automatic logout.</p>
              <ul>
                <li>Username & password login</li>
                <li>Ticket generation & validation</li>
                <li>Auto-logout on expiry</li>
              </ul>
            </article>
            <article className="feature-card outline-card">
              <div className="feature-icon">⚡</div>
              <h2>OAuth 2.0 Authentication</h2>
              <p>Real OAuth 2.0 flow with Google and GitHub. Redirect to provider and return with access tokens.</p>
              <ul>
                <li>Google OAuth integration</li>
                <li>GitHub OAuth integration</li>
                <li>Token management</li>
              </ul>
            </article>
          </div>
        </section>
      );
    }

    if (route === '/login') {
      return (
        <section className="login-shell">
          <div className="login-card">
            <div className="login-tabs">
              <button className={`tab-item ${authTab === 'Kerberos' ? 'active' : ''}`} onClick={() => setAuthTab('Kerberos')}>Kerberos</button>
              <button className={`tab-item ${authTab === 'OAuth 2.0' ? 'active' : ''}`} onClick={() => setAuthTab('OAuth 2.0')}>OAuth 2.0</button>
            </div>
            <div className="login-body">
              <h1>Authentication Demo</h1>
              <p>Choose your authentication method and proceed with the demo flow.</p>

              {authTab === 'Kerberos' ? (
                <form className="login-form" onSubmit={(event) => {
                  event.preventDefault();
                  const username = event.target.username.value.trim();
                  const password = event.target.password.value.trim();
                  loginKerberos(username, password);
                }}>
                  <label htmlFor="username">Username</label>
                  <input id="username" name="username" placeholder="Enter username" />
                  <label htmlFor="password">Password</label>
                  <input id="password" name="password" type="password" placeholder="Enter password" />
                  <button type="submit" className="btn btn-primary btn-block">Login with Kerberos</button>
                  <p className="hint">Demo: Use any username/password. Kerberos ticket will expire in 30 seconds.</p>
                </form>
              ) : (
                <div className="oauth-list">
                  <button className="btn btn-primary btn-block" onClick={() => completeOAuth('Google')}>Login with Google</button>
                  <button className="btn btn-secondary btn-block" onClick={() => completeOAuth('GitHub')}>Login with GitHub</button>
                  <p className="hint">This is a simulated OAuth flow for demo purposes only.</p>
                </div>
              )}

              {message && <div className="page-message">{message}</div>}
            </div>
          </div>
        </section>
      );
    }

    if (route === '/dashboard') {
      if (!activeKerberos && !activeOAuth) {
        return (
          <section className="login-shell">
            <div className="login-card">
              <h1>Access Required</h1>
              <p>Please login first to access the dashboard.</p>
              <button className="btn btn-primary btn-block" onClick={() => navigate('/login')}>Go to Login</button>
            </div>
          </section>
        );
      }

      return (
        <section className="dashboard-shell">
          <div className="dashboard-panel">
            <div className="dashboard-header">
              <div>
                <span className="eyebrow">Welcome back,</span>
                <h1>{activeKerberos ? kerberosData.username : oauthData.userEmail}</h1>
                <p className="dashboard-copy">You are successfully authenticated.</p>
              </div>
              <button className="btn btn-secondary" onClick={logout}>Logout</button>
            </div>

            <div className="dashboard-grid">
              <article className="dashboard-card">
                <h2>Authentication Method</h2>
                <p><strong>Auth Type</strong></p>
                <span className="status-pill">{activeKerberos ? 'Kerberos Ticket' : 'OAuth 2.0'}</span>
                <p><strong>Username</strong></p>
                <span>{activeKerberos ? kerberosData.username : oauthData.userEmail}</span>
              </article>

              <article className="dashboard-card">
                <h2>Ticket Details</h2>
                <p><strong>Ticket ID</strong></p>
                <div className="detail-box">{activeKerberos ? kerberosData.ticket : maskToken(oauthData.accessToken)}</div>
                <p><strong>Expiry Status</strong></p>
                <span className={`status-pill ${activeKerberos && ticketSeconds <= 0 ? 'expired' : 'valid'}`}>{activeKerberos ? (ticketSeconds > 0 ? 'Valid' : 'Expired') : 'Active'}</span>
              </article>

              {activeKerberos && (
                <article className="dashboard-card">
                  <h2>Ticket Expiry Timer</h2>
                  <div className="timer-value">{ticketSeconds}s</div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${Math.max(0, (ticketSeconds / 30) * 100)}%` }} />
                  </div>
                </article>
              )}
            </div>
          </div>
        </section>
      );
    }

    return null;
  }, [route, kerberosData, oauthData, ticketSeconds, message, authTab, activeKerberos, activeOAuth]);

  return (
    <div className="App">
      <div className="app-shell">
        <header className="nav-shell">
          <div className="brand" onClick={() => navigate('/')}>ModernAuth</div>
          <div className="nav-actions">
            <button className="nav-link" onClick={() => navigate('/login')}>Login</button>
            <button className="nav-link" onClick={() => navigate('/dashboard')}>Dashboard</button>
          </div>
        </header>
        {routeContent}
      </div>
    </div>
  );
}

export default App;
