import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';

function App() {
  const [apiStatus, setApiStatus] = useState<string>('Connexion en cours...');

  useEffect(() => {
    fetch('http://localhost:3000/api/health')
      .then((res) => res.json())
      .then((data) => setApiStatus(`${data.message} (${data.db_time})`))
      .catch(() => setApiStatus('Erreur de connexion à l’API'));
  }, []);

  return (
    <div style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>⚡ EnergyField — Outil Interne Web & Mobile</h1>
      <p><strong>Statut Système :</strong> {apiStatus}</p>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
