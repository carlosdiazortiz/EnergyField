import { describe, it, expect } from 'vitest';
import { calculateQuoteTotals, canStartIntervention } from './businessLogic';

describe('Logique Métier EnergyField', () => {
  it('calcule correctement les montants HT et TTC d’un devis matériel', () => {
    const lines = [
      { quantity: 2, unit_price: 145.5 }, // 291.00 €
      { quantity: 10, unit_price: 12.8 }, // 128.00 €
    ];

    const result = calculateQuoteTotals(lines);
    expect(result.totalHT).toBe(419);
    expect(result.totalTTC).toBe(502.8);
  });

  it('rejette un devis contenant une quantité négative ou nulle', () => {
    expect(() => calculateQuoteTotals([{ quantity: 0, unit_price: 100 }])).toThrow(
      'Quantité ou prix unitaire invalide'
    );
  });

  it('bloque le démarrage du chantier si la checklist sécurité est incomplète', () => {
    expect(canStartIntervention({ epi: true, consignation: false, balisage: true })).toBe(false);
    expect(canStartIntervention({ epi: true, consignation: true, balisage: true })).toBe(true);
  });
});
