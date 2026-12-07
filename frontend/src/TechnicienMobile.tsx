import React, { useEffect, useRef, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Intervention {
  id: number;
  scheduled_date: string;
  safety_checklist_done: boolean;
  client_signature_url: string | null;
  status: 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE';
  quote_number: string;
  company_name: string;
  address: string;
}

export function TechnicienMobile({ token }: { token: string }) {
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [selected, setSelected] = useState<Intervention | null>(null);

  // État des 3 points de contrôle sécurité
  const [checks, setChecks] = useState({ epi: false, consignation: false, balisage: false });

  // Références pour le pad de signature tactile
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const loadInterventions = async () => {
    const res = await fetch(`${API_URL}/api/interventions`, { headers });
    const data = await res.json();
    setInterventions(data);
    if (selected) {
      const updated = data.find((i: Intervention) => i.id === selected.id);
      setSelected(updated || null);
    }
  };

  useEffect(() => { loadInterventions(); }, []);

  // Valider la checklist sécurité
  const validateSafety = async () => {
    if (!selected || !checks.epi || !checks.consignation || !checks.balisage) return;
    await fetch(`${API_URL}/api/interventions/${selected.id}/safety`, {
      method: 'PATCH',
      headers,
    });
    loadInterventions();
  };

  // Gestion du dessin sur le Canvas (Souris & Écran Tactile)
  const getCoords = (e: any) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDrawing = (e: any) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  };

  // Enregistrer la signature et clôturer
  const submitSignature = async () => {
    if (!selected || !canvasRef.current) return;
    const signatureDataUrl = canvasRef.current.toDataURL('image/png');
    await fetch(`${API_URL}/api/interventions/${selected.id}/complete`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ signature: signatureDataUrl }),
    });
    loadInterventions();
  };

  // Vue détaillée d'une intervention sélectionnée
  if (selected) {
    return (
      <div style={{ maxWidth: '480px', margin: '0 auto', border: '1px solid #ddd', borderRadius: '12px', padding: '1.2rem', background: '#fff' }}>
        <button onClick={() => { setSelected(null); setChecks({ epi: false, consignation: false, balisage: false }); }} style={{ marginBottom: '1rem', cursor: 'pointer' }}>
          ← Retour aux chantiers
        </button>

        <h3 style={{ margin: '0 0 4px 0' }}>🏗️ {selected.company_name}</h3>
        <p style={{ color: '#666', fontSize: '0.9rem', margin: '0 0 1rem 0' }}>📍 {selected.address} | Devis : {selected.quote_number}</p>

        {/* ÉTAPE 1 : CHECKLIST SÉCURITÉ */}
        {!selected.safety_checklist_done ? (
          <div style={{ background: '#fff3cd', border: '1px solid #ffeeba', padding: '1rem', borderRadius: '8px' }}>
            <h4 style={{ marginTop: 0, color: '#856404' }}>⚠️ Analyse de Risques & Sécurité Obligatoire</h4>
            <label style={{ display: 'block', margin: '10px 0', cursor: 'pointer' }}>
              <input type="checkbox" checked={checks.epi} onChange={(e) => setChecks({ ...checks, epi: e.target.checked })} /> Port des EPI (casque, gants isolants, chaussures)
            </label>
            <label style={{ display: 'block', margin: '10px 0', cursor: 'pointer' }}>
              <input type="checkbox" checked={checks.consignation} onChange={(e) => setChecks({ ...checks, consignation: e.target.checked })} /> Consignation électrique & VAT vérifiée
            </label>
            <label style={{ display: 'block', margin: '10px 0', cursor: 'pointer' }}>
              <input type="checkbox" checked={checks.balisage} onChange={(e) => setChecks({ ...checks, balisage: e.target.checked })} /> Balisage de la zone d'intervention
            </label>

            <button
              disabled={!checks.epi || !checks.consignation || !checks.balisage}
              onClick={validateSafety}
              style={{
                width: '100%', padding: '12px', marginTop: '10px', border: 'none', borderRadius: '6px', fontWeight: 'bold', color: 'white',
                background: checks.epi && checks.consignation && checks.balisage ? '#28a745' : '#aaa',
                cursor: checks.epi && checks.consignation && checks.balisage ? 'pointer' : 'not-allowed'
              }}>
              Valider la sécurité & Démarrer le chantier
            </button>
          </div>
        ) : selected.status !== 'TERMINEE' ? (
          /* ÉTAPE 2 : SIGNATURE CLIENT TACTILE */
          <div style={{ background: '#f8f9fa', padding: '1rem', borderRadius: '8px', border: '1px solid #ddd' }}>
            <p style={{ color: 'green', fontWeight: 'bold', marginTop: 0 }}>✅ Sécurité validée — Intervention en cours</p>
            <p style={{ fontSize: '0.9rem' }}>Faire signer le client ci-dessous pour clôturer :</p>

            <canvas
              ref={canvasRef}
              width={380}
              height={150}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={() => setIsDrawing(false)}
              onMouseLeave={() => setIsDrawing(false)}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={() => setIsDrawing(false)}
              style={{ border: '2px dashed #0056b3', borderRadius: '6px', background: '#fff', touchAction: 'none', width: '100%' }}
            />

            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              <button onClick={clearCanvas} style={{ flex: 1, padding: '10px', cursor: 'pointer' }}>Effacer</button>
              <button onClick={submitSignature} style={{ flex: 2, padding: '10px', background: '#0056b3', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                Signer & Clôturer
              </button>
            </div>
          </div>
        ) : (
          /* ÉTAPE 3 : BON SIGNÉ */
          <div style={{ background: '#d4edda', padding: '1rem', borderRadius: '8px', color: '#155724' }}>
            <h4>🎉 Intervention terminée et signée</h4>
            {selected.client_signature_url && (
              <img src={selected.client_signature_url} alt="Signature client" style={{ background: '#fff', border: '1px solid #ccc', borderRadius: '4px', maxWidth: '100%' }} />
            )}
          </div>
        )}
      </div>
    );
  }

  // Liste des interventions du technicien
  return (
    <div style={{ maxWidth: '480px', margin: '0 auto' }}>
      <h3>📱 Mes Interventions Terrain ({interventions.length})</h3>
      {interventions.length === 0 ? (
        <p style={{ color: '#666' }}>Aucune intervention planifiée. Créez un devis depuis l'espace Bureau !</p>
      ) : (
        interventions.map((inter) => (
          <div
            key={inter.id}
            onClick={() => setSelected(inter)}
            style={{
              padding: '1rem', marginBottom: '12px', border: '1px solid #ddd', borderRadius: '8px',
              cursor: 'pointer', background: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{inter.company_name}</strong>
              <span style={{
                padding: '3px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold',
                background: inter.status === 'TERMINEE' ? '#d4edda' : inter.status === 'EN_COURS' ? '#fff3cd' : '#cce5ff',
                color: inter.status === 'TERMINEE' ? '#155724' : inter.status === 'EN_COURS' ? '#856404' : '#004085'
              }}>
                {inter.status}
              </span>
            </div>
            <p style={{ margin: '6px 0 0 0', fontSize: '0.85rem', color: '#555' }}>📍 {inter.address}</p>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: '#888' }}>Devis associé : {inter.quote_number}</p>
          </div>
        ))
      )}
    </div>
  );
}
