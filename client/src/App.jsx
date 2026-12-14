import { useEffect, useState } from 'react';
import { api } from './api';
import Auth from './components/Auth.jsx';
import Dashboard from './components/Dashboard.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('ledgerly_token')) return setReady(true);
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => localStorage.removeItem('ledgerly_token'))
      .finally(() => setReady(true));
  }, []);

  const onAuth = ({ token, user }) => {
    localStorage.setItem('ledgerly_token', token);
    setUser(user);
  };
  const logout = () => {
    localStorage.removeItem('ledgerly_token');
    setUser(null);
  };

  if (!ready) return null;
  return (
    <div className="app">
      <header>
        <h1>Ledgerly</h1>
        {user && (
          <div className="who">
            <span>Hi, {user.name}</span>
            <button className="ghost" onClick={logout}>Log out</button>
          </div>
        )}
      </header>
      {user ? <Dashboard user={user} setUser={setUser} /> : <Auth onAuth={onAuth} />}
    </div>
  );
}
