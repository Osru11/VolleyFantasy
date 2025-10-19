// src/controllers/playerPerformanceController.ts
import { Request, Response } from 'express';
import PlayerPerformance from '@/models/PlayerPerformance';
import FantasyTeam from '@/models/FantasyTeam';
import Player from '@/models/Player';
import { asyncHandler } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';

// Importar Match para asegurar que el modelo esté registrado
import Match from '@/models/Match';
// Forzar registro del modelo
void Match;

/**
 * Obtiene las performances de todos los jugadores de un fantasy team
 * GET /api/player-performances/fantasy-team/:userId/:leagueId?matchday=1
 */
export const getFantasyTeamPerformances = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { userId, leagueId } = req.params;
    const { matchday } = req.query;

    if (!userId || !leagueId) {
      res.status(400).json({
        success: false,
        message: 'Se requieren userId y leagueId'
      });
      return;
    }

    const fantasyTeam = await FantasyTeam.findOne({
      user: userId,
      league: leagueId
    });

    if (!fantasyTeam) {
      res.status(404).json({
        success: false,
        message: 'Equipo fantasy no encontrado'
      });
      return;
    }

    // Obtener todos los IDs de jugadores del equipo
    const allPlayerIds = [
      ...fantasyTeam.squad.opposites,
      ...fantasyTeam.squad.liberos,
      ...fantasyTeam.squad.middles,
      ...fantasyTeam.squad.receivers,
      ...fantasyTeam.squad.setters,
      ...fantasyTeam.squad.coaches
    ];

    // Construir query
    const query: any = {
      player: { $in: allPlayerIds }
    };

    if (matchday) {
      query.matchday = parseInt(matchday as string);
    }

    // Obtener performances
    const performances = await PlayerPerformance.find(query)
      .populate({
        path: 'player',
        select: 'name position team marketValue injured suspended',
        populate: {
          path: 'team',
          select: 'name shortName logo'
        }
      })
      .populate({
        path: 'match',
        select: 'homeTeam awayTeam matchday result',
        populate: [
          { path: 'homeTeam', select: 'name logo' },
          { path: 'awayTeam', select: 'name logo' }
        ]
      })
      .sort({ matchday: -1, fantasyPoints: -1 });

    // Calcular estadísticas agregadas
    const totalPoints = performances.reduce(
      (sum, perf) => sum + perf.fantasyPoints,
      0
    );
    const averagePoints = performances.length > 0 
      ? totalPoints / performances.length 
      : 0;

    // Agrupar performances por jugador
    const playerPerformances = new Map<string, any>();
    performances.forEach(perf => {
      const playerId = (perf.player as any)._id.toString();
      if (!playerPerformances.has(playerId)) {
        playerPerformances.set(playerId, {
          player: perf.player,
          performances: [],
          totalPoints: 0,
          matchesPlayed: 0
        });
      }
      const playerData = playerPerformances.get(playerId);
      playerData.performances.push(perf);
      playerData.totalPoints += perf.fantasyPoints;
      playerData.matchesPlayed++;
    });

    res.json({
      success: true,
      data: {
        performances,
        playersSummary: Array.from(playerPerformances.values()).map(p => ({
          player: p.player,
          totalPoints: Math.round(p.totalPoints * 100) / 100,
          averagePoints: Math.round((p.totalPoints / p.matchesPlayed) * 100) / 100,
          matchesPlayed: p.matchesPlayed
        })),
        summary: {
          totalPerformances: performances.length,
          totalPoints: Math.round(totalPoints * 100) / 100,
          averagePoints: Math.round(averagePoints * 100) / 100,
          playersCount: allPlayerIds.length,
          playersWithPerformances: playerPerformances.size
        }
      }
    });
  }
);

/**
 * Obtiene las performances del fantasy team del usuario autenticado
 * GET /api/player-performances/my-team/:leagueId?matchday=1
 */
export const getMyTeamPerformances = asyncHandler(
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { leagueId } = req.params;
    const { matchday } = req.query;

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Usuario no autenticado'
      });
      return;
    }

    const fantasyTeam = await FantasyTeam.findOne({
      user: req.user.id,
      league: leagueId
    });

    if (!fantasyTeam) {
      res.status(404).json({
        success: false,
        message: 'Equipo fantasy no encontrado'
      });
      return;
    }

    const allPlayerIds = [
      ...fantasyTeam.squad.opposites,
      ...fantasyTeam.squad.liberos,
      ...fantasyTeam.squad.middles,
      ...fantasyTeam.squad.receivers,
      ...fantasyTeam.squad.setters,
      ...fantasyTeam.squad.coaches
    ];

    const query: any = {
      player: { $in: allPlayerIds }
    };

    if (matchday) {
      query.matchday = parseInt(matchday as string);
    }

    const performances = await PlayerPerformance.find(query)
      .populate({
        path: 'player',
        select: 'name position team marketValue injured suspended',
        populate: {
          path: 'team',
          select: 'name shortName logo'
        }
      })
      .populate({
        path: 'match',
        select: 'homeTeam awayTeam matchday result',
        populate: [
          { path: 'homeTeam', select: 'name logo' },
          { path: 'awayTeam', select: 'name logo' }
        ]
      })
      .sort({ matchday: -1, fantasyPoints: -1 });

    const totalPoints = performances.reduce(
      (sum, perf) => sum + perf.fantasyPoints,
      0
    );
    const averagePoints = performances.length > 0 
      ? totalPoints / performances.length 
      : 0;

    // Agrupar por jugador
    const playerPerformances = new Map<string, any>();
    performances.forEach(perf => {
      const playerId = (perf.player as any)._id.toString();
      if (!playerPerformances.has(playerId)) {
        playerPerformances.set(playerId, {
          player: perf.player,
          performances: [],
          totalPoints: 0,
          matchesPlayed: 0
        });
      }
      const playerData = playerPerformances.get(playerId);
      playerData.performances.push(perf);
      playerData.totalPoints += perf.fantasyPoints;
      playerData.matchesPlayed++;
    });

    res.json({
      success: true,
      data: {
        performances,
        playersSummary: Array.from(playerPerformances.values()).map(p => ({
          player: p.player,
          totalPoints: Math.round(p.totalPoints * 100) / 100,
          averagePoints: Math.round((p.totalPoints / p.matchesPlayed) * 100) / 100,
          matchesPlayed: p.matchesPlayed
        })),
        summary: {
          totalPerformances: performances.length,
          totalPoints: Math.round(totalPoints * 100) / 100,
          averagePoints: Math.round(averagePoints * 100) / 100,
          playersCount: allPlayerIds.length,
          playersWithPerformances: playerPerformances.size
        }
      }
    });
  }
);

/**
 * Busca performances de jugadores por nombre o apellido
 * GET /api/player-performances/search?name=Juan&matchday=1&limit=50
 */
export const searchPlayerPerformances = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { name, matchday, limit = '50' } = req.query;

    if (!name || typeof name !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Se requiere el parámetro "name" para realizar la búsqueda'
      });
      return;
    }

    // Buscar jugadores por nombre (case-insensitive)
    const searchRegex = new RegExp(name.trim(), 'i');
    const players = await Player.find({
      name: searchRegex
    }).select('_id name position team');

    if (players.length === 0) {
      res.json({
        success: true,
        data: {
          performances: [],
          playersFound: []
        },
        message: 'No se encontraron jugadores con ese nombre'
      });
      return;
    }

    const playerIds = players.map(p => p._id);

    const query: any = {
      player: { $in: playerIds }
    };

    if (matchday) {
      query.matchday = parseInt(matchday as string);
    }

    const performances = await PlayerPerformance.find(query)
      .populate({
        path: 'player',
        select: 'name position team marketValue injured suspended',
        populate: {
          path: 'team',
          select: 'name shortName logo'
        }
      })
      .populate({
        path: 'match',
        select: 'homeTeam awayTeam matchday result',
        populate: [
          { path: 'homeTeam', select: 'name logo' },
          { path: 'awayTeam', select: 'name logo' }
        ]
      })
      .sort({ matchday: -1, fantasyPoints: -1 })
      .limit(parseInt(limit as string));

    res.json({
      success: true,
      data: {
        performances,
        playersFound: players.map(p => ({
          _id: p._id,
          name: p.name,
          position: p.position
        })),
        performancesCount: performances.length
      }
    });
  }
);

/**
 * Obtiene el historial completo de performances de un jugador específico
 * GET /api/player-performances/player/:playerId?matchday=1&limit=20
 */
export const getPlayerPerformanceHistory = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { playerId } = req.params;
    const { limit = '20', matchday } = req.query;

    if (!playerId) {
      res.status(400).json({
        success: false,
        message: 'Se requiere el playerId'
      });
      return;
    }

    const player = await Player.findById(playerId)
      .populate('team', 'name shortName logo');
      
    if (!player) {
      res.status(404).json({
        success: false,
        message: 'Jugador no encontrado'
      });
      return;
    }

    const query: any = { player: playerId };
    if (matchday) {
      query.matchday = parseInt(matchday as string);
    }

    const performances = await PlayerPerformance.find(query)
      .populate({
        path: 'match',
        select: 'homeTeam awayTeam matchday result',
        populate: [
          { path: 'homeTeam', select: 'name logo' },
          { path: 'awayTeam', select: 'name logo' }
        ]
      })
      .sort({ matchday: -1 })
      .limit(parseInt(limit as string));

    // Calcular estadísticas
    const totalPoints = performances.reduce(
      (sum, perf) => sum + perf.fantasyPoints,
      0
    );
    const averagePoints = performances.length > 0 
      ? totalPoints / performances.length 
      : 0;

    const bestPerformance = performances.length > 0
      ? performances.reduce((best, current) => 
          current.fantasyPoints > best.fantasyPoints ? current : best
        )
      : null;

    const worstPerformance = performances.length > 0
      ? performances.reduce((worst, current) => 
          current.fantasyPoints < worst.fantasyPoints ? current : worst
        )
      : null;

    // Estadísticas agregadas de stats
    const aggregatedStats = performances.reduce((acc, perf) => ({
      kills: acc.kills + perf.stats.kills,
      blocks: acc.blocks + perf.stats.blocks,
      aces: acc.aces + perf.stats.aces,
      digs: acc.digs + perf.stats.digs,
      assists: acc.assists + perf.stats.assists,
      errors: acc.errors + perf.stats.errors
    }), { kills: 0, blocks: 0, aces: 0, digs: 0, assists: 0, errors: 0 });

    res.json({
      success: true,
      data: {
        player: {
          _id: player._id,
          name: player.name,
          position: player.position,
          team: player.team,
          marketValue: player.marketValue,
          injured: player.injured,
          suspended: player.suspended
        },
        performances,
        stats: {
          totalPerformances: performances.length,
          totalPoints: Math.round(totalPoints * 100) / 100,
          averagePoints: Math.round(averagePoints * 100) / 100,
          bestPerformance: bestPerformance ? {
            matchday: bestPerformance.matchday,
            points: bestPerformance.fantasyPoints,
            match: bestPerformance.match
          } : null,
          worstPerformance: worstPerformance ? {
            matchday: worstPerformance.matchday,
            points: worstPerformance.fantasyPoints,
            match: worstPerformance.match
          } : null,
          aggregatedStats
        }
      }
    });
  }
);