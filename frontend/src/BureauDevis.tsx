import React, { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Client { id: number; company_name: string; address: string; }
interface Material { id: number; reference: string; label: string; unit_price: string; }
interface Quote { id: number; quote_number: string; company_name: string; total_ht: string; status: string; }

export function BureauDevis({ token }: { token: string }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);

  const [selectedClient, setSelectedClient] = useState<number>(0);
  const [selectedMaterial, setSelectedMaterial] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [cart, setCart] = useState<{ material_id: number; label: string; quantity: number; unit_price: number }[]>([]);
  const [message, setMessage] = useState<string>('');

  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const loadData = async () => {
    const [resClients, resMat, resQuotes] = await Promise.all([
      fetch(`${API_URL}/api/clients`, { headers }),
      fetch(`${API_URL}/api/materials`, { headers }),
      fetch(`${API_URL}/api/quotes`, { headers }),
    ]);
    const c = await resClients.json();
    const m = await resMat.json();
    const q = await resQuotes.json();

    setClients(c);
    setMaterials(m);
    setQuotes(q);
    if (c.length > 0) setSelectedClient(c[0].id);
    if (m.length > 0) setSelectedMaterial(m[0].id);
  };

  useEffect(() => { loadData(); }, []);

  const addLine = () => {
    const mat = materials.find((m) => m.id === Number(selectedMaterial));
    if (!mat || quantity <= 0) return;
    setCart([...cart, { material_id: mat.id, label: mat.label, quantity, unit_price: parseFloat(mat.unit_price) }]);
    setQuantity(1);
  };

  const totalHT = cart.reduce((acc, item) => acc + item.quantity * item.unit_price, 0);

  const submitQuote = async () => {
    if (!selectedClient || cart.length === 0) return;
    const res = await fetch(`${API_URL}/api/quotes`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ client_id: selectedClient, items: cart }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessage(`✅ Devis ${data.quote_number} enregistré et transmis au technicien terrain !`);
      setCart([]);
      loadData();
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
      {/* Formulaire de création */}
      <div style={{ padding: '1.5rem', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h3>📝 Nouveau Devis Client</h3>
        
        <label style={{ display: 'block', marginTop: '1rem', fontWeight: 'bold' }}>Client :</label>
        <select value={selectedClient} onChange={(e) => setSelectedClient(Number(e.target.value))} style={{ width: '100%', padding: '8px' }}>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
        </select>

        <label style={{ display: 'block', marginTop: '1rem', fontWeight: 'bold' }}>Ajouter du matériel électrique :</label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <select value={selectedMaterial} onChange={(e) => setSelectedMaterial(Number(e.target.value))} style={{ flex: 1, padding: '8px' }}>
            {materials.map((m) => <option key={m.id} value={m.id}>{m.reference} - {m.label} ({m.unit_price} €)</option>)}
          </select>
          <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} style={{ width: '60px', padding: '8px' }} />
          <button onClick={addLine} style={{ padding: '8px 12px', cursor: 'pointer' }}>+ Ajouter</button>
        </div>

        {/* Lignes du devis */}
        {cart.length > 0 && (
          <div style={{ marginTop: '1.5rem', background: '#f9f9f9', padding: '1rem', borderRadius: '6px' }}>
            {cart.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span>{item.quantity}x {item.label}</span>
                <strong>{(item.quantity * item.unit_price).toFixed(2)} €</strong>
              </div>
            ))}
            <hr />
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Total HT :</span><strong>{totalHT.toFixed(2)} €</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#0056b3' }}>
              <span>Total TTC (TVA 20%) :</span><strong>{(totalHT * 1.2).toFixed(2)} €</strong>
            </div>

            <button onClick={submitQuote} style={{ marginTop: '1rem', width: '100%', padding: '10px', background: '#0056b3', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
              Valider le devis & Planifier le chantier
            </button>
          </div>
        )}

        {message && <p style={{ color: 'green', marginTop: '1rem', fontWeight: 'bold' }}>{message}</p>}
      </div>

      {/* Historique des devis */}
      <div style={{ padding: '1.5rem', border: '1px solid #ddd', borderRadius: '8px' }}>
        <h3>📂 Devis enregistrés ({quotes.length})</h3>
        {quotes.length === 0 ? <p>Aucun devis pour le moment.</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                <th>N°</th><th>Client</th><th>Montant HT</th><th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map((q) => (
                <tr key={q.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '8px 0' }}><strong>{q.quote_number}</strong></td>
                  <td>{q.company_name}</td>
                  <td>{q.total_ht} €</td>
                  <td><span style={{ background: '#d4edda', color: '#155724', padding: '2px 6px', borderRadius: '4px', fontSize: '0.8rem' }}>{q.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
