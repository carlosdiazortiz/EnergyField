import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { BureauDevis } from './BureauDevis';
import { TechnicienMobile } from './TechnicienMobile';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';



interface User {
  id: number;
  full_name: string;
  role: 'ADMIN' | 'CHARGE_AFFAIRES' | 'TECHNICIEN';
  email: string;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleLogin = async (email: string, password: string) => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setUser(data.user);
      setToken(data.token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <div style={{ fontFamily: 'sans-serif', maxWidth: '420px', margin: '4rem auto', padding: '2rem', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h2>⚡ EnergyField — Connexion</h2>
        <p style={{ color: '#555', fontSize: '0.9rem' }}>Choisissez un profil de démonstration :</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '1rem' }}>
          <button 
            onClick={() => handleLogin('affaires@fauche-demo.fr', 'Password123!')}
            style={{ padding: '12px', background: '#0056b3', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            🏢 Espace Bureau (Chargée d'affaires)
          </button>
          
          <button 
            onClick={() => handleLogin('tech@fauche-demo.fr', 'Password123!')}
            style={{ padding: '12px', background: '#28a745', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}>
            👷‍♂️ Espace Mobile (Technicien terrain)
          </button>
        </div>

        {error && <p style={{ color: 'red', marginTop: '1rem' }}>{error}</p>}
      </div>
    );
  }

  return (
    <div style={{ fontFamily: 'sans-serif', padding: '1.5rem' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', paddingBottom: '1rem' }}>
        <div>
          <strong>⚡ EnergyField</strong> | {user.full_name}
        </div>
        <button onClick={() => { setUser(null); setToken(''); }}>Déconnexion</button>
      </header>

      <main style={{ marginTop: '2rem' }}>
        {user.role === 'CHARGE_AFFAIRES' ? (
          <div>
            <BureauDevis token={token} />
            <p>Bienvenue dans l'espace bureau. Prêt à intégrer le formulaire de devis.</p>
          </div>
        ) : (
          <div>
            <TechnicienMobile token={token} />
            <p>Bienvenue sur l'interface mobile. Prêt à intégrer la validation sécurité chantier.</p>
          </div>
        )}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
