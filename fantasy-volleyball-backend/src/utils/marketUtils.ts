/**
 * Calcula la volatilidad de precios
 */
export function calculatePriceVolatility(prices: number[]): number {
  if (prices.length < 2) return 0;
  
  const mean = prices.reduce((sum, price) => sum + price, 0) / prices.length;
  const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
  
  return Math.sqrt(variance);
}

/**
 * Obtiene recomendación de acción basada en análisis
 */
export function getPlayerRecommendation(
  player: any, 
  avgTransferPrice: number, 
  volatility: number
): string {
  const currentPrice = player.marketValue;
  const priceDiff = ((avgTransferPrice - currentPrice) / currentPrice) * 100;

  if (priceDiff > 10) {
    return 'BUY - El jugador está infravalorado';
  } else if (priceDiff < -10) {
    return 'SELL - El jugador está sobrevalorado';
  } else if (volatility > currentPrice * 0.2) {
    return 'WAIT - Alta volatilidad, esperar mejor momento';
  } else {
    return 'HOLD - Precio estable, mantener posición';
  }
}

/**
 * Analiza las necesidades del equipo
 */
export async function analyzeFantasyTeamNeeds(fantasyTeam: any): Promise<string[]> {
  const needs: string[] = [];
  
  // Verificar liberos
  if (!fantasyTeam.squad.liberos) {
    needs.push('LIB');
  }
  
  // Verificar otras posiciones (mínimo 2 por posición recomendado)
  const positions = [
    { field: 'middles', position: 'CEN', min: 2 },
    { field: 'setters', position: 'SET', min: 2 },
    { field: 'receivers', position: 'REC', min: 2 },
    { field: 'opposites', position: 'OPP', min: 2 }
  ];

  positions.forEach(({ field, position, min }) => {
    const current = fantasyTeam.squad[field]?.length || 0;
    if (current < min) {
      needs.push(position);
    }
  });

  return needs;
}