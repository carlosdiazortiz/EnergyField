export interface QuoteLine {
  quantity: number;
  unit_price: number;
}

export interface SafetyChecklist {
  epi: boolean;
  consignation: boolean;
  balisage: boolean;
}

// 1. Calcul du montant total HT et TTC d'un devis
export function calculateQuoteTotals(items: QuoteLine[], vatRate = 0.2) {
  const totalHT = items.reduce((sum, item) => {
    if (item.quantity <= 0 || item.unit_price < 0) {
      throw new Error('Quantité ou prix unitaire invalide');
    }
    return sum + item.quantity * item.unit_price;
  }, 0);

  const roundedHT = Math.round(totalHT * 100) / 100;
  const roundedTTC = Math.round(roundedHT * (1 + vatRate) * 100) / 100;

  return { totalHT: roundedHT, totalTTC: roundedTTC };
}

// 2. Vérification stricte de la sécurité chantier avant démarrage
export function canStartIntervention(checklist: SafetyChecklist): boolean {
  return Boolean(checklist.epi && checklist.consignation && checklist.balisage);
}
