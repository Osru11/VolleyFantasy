// src/controllers/matchController.ts - CORREGIDO
import { Request, Response } from 'express';
import { asyncHandler } from '@/middleware/errorHandler';

export const getUpcomingMatches = asyncHandler(async (req: Request, res: Response) => {
  // Simulación de próximos partidos
  const matches = [
    {
      id: 1,
      homeTeam: { name: 'Real Madrid', logo: '/logos/real-madrid.png' },
      awayTeam: { name: 'Barcelona', logo: '/logos/barcelona.png' },
      date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      competition: 'LaLiga'
    },
    {
      id: 2,
      homeTeam: { name: 'Valencia', logo: '/logos/valencia.png' },
      awayTeam: { name: 'Sevilla', logo: '/logos/sevilla.png' },
      date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      competition: 'LaLiga'
    }
  ];

  // ✅ CORREGIDO: return statement correcto
  return res.json({
    success: true,
    data: { matches }
  });
});

export const getMatchResults = asyncHandler(async (req: Request, res: Response) => {
  const { matchId } = req.params;

  // Simulación de resultados
  const matchResult = {
    id: matchId,
    homeTeam: { name: 'Real Madrid', score: 3 },
    awayTeam: { name: 'Barcelona', score: 1 },
    date: new Date(Date.now() - 24 * 60 * 60 * 1000),
    status: 'finished',
    playerStats: []
  };

  // ✅ CORREGIDO: return statement correcto
  return res.json({
    success: true,
    data: { matchResult }
  });
});