// src/controllers/fantasyTeamController.ts - CORREGIDO PARA VOLLEYBALL
import { Request, Response } from 'express';
import FantasyTeam from '@/models/FantasyTeam';
import Player from '@/models/Player';
import { asyncHandler } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';

// Nueva función para obtener equipo por userId y leagueId (sin autenticación)
export const getTeamByUserAndLeague = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { userId, leagueId } = req.params;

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
  }).populate([
    {
      path: 'squad.opposites squad.liberos squad.middles squad.receivers squad.setters squad.coaches',
      populate: { path: 'team', select: 'name shortName logo' }
    },
    {
      path: 'formation.lineup formation.bench formation.captain',
      populate: { path: 'team', select: 'name shortName logo' }
    }
  ]);

  if (!fantasyTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo fantasy no encontrado'
    });
    return;
  }

  res.json({
    success: true,
    data: { fantasyTeam }
  });
});

export const getMyTeam = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leagueId } = req.params;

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
  }).populate([
    {
      path: 'squad.opposites squad.liberos squad.middles squad.receivers squad.setters squad.coaches',
      populate: { path: 'team', select: 'name shortName logo' }
    },
    {
      path: 'formation.lineup formation.bench formation.captain',
      populate: { path: 'team', select: 'name shortName logo' }
    }
  ]);

  if (!fantasyTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo fantasy no encontrado'
    });
    return;
  }

  res.json({
    success: true,
    data: { fantasyTeam }
  });
});

export const updateFormation = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { lineup, bench, captain } = req.body;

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

  // Validaciones básicas
  if (lineup.length > 7) {
    res.status(400).json({
      success: false,
      message: 'La formación no puede tener más de 7 jugadores en pista'
    });
    return;
  }

  if (bench && bench.length > 4) {
    res.status(400).json({
      success: false,
      message: 'El banquillo no puede tener más de 4 jugadores'
    });
    return;
  }

  if (captain && !lineup.includes(captain)) {
    res.status(400).json({
      success: false,
      message: 'El capitán debe estar en la alineación titular'
    });
    return;
  }

  // Verificar que todos los jugadores pertenezcan al equipo
  const allPlayers = [...lineup, ...(bench || [])];
  const squadPlayers = [
    ...fantasyTeam.squad.opposites,
    ...fantasyTeam.squad.liberos,
    ...fantasyTeam.squad.middles, 
    ...fantasyTeam.squad.receivers,
    ...fantasyTeam.squad.setters,
    ...fantasyTeam.squad.coaches,
  ].map(id => id.toString());

  const invalidPlayers = allPlayers.filter(playerId => !squadPlayers.includes(playerId));
  
  if (invalidPlayers.length > 0) {
    res.status(400).json({
      success: false,
      message: 'Algunos jugadores no pertenecen a tu equipo'
    });
    return;
  }

  // Función helper para contar posiciones
  const countPositions = (playerIds: string[]) => {
    const counts = {
      liberos: 0,
      middles: 0,
      opposites: 0,
      setters: 0,
      receivers: 0,
      coaches: 0
    };

    playerIds.forEach(playerId => {
      if (fantasyTeam.squad.liberos.map(id => id.toString()).includes(playerId)) {
        counts.liberos++;
      } else if (fantasyTeam.squad.middles.map(id => id.toString()).includes(playerId)) {
        counts.middles++;
      } else if (fantasyTeam.squad.opposites.map(id => id.toString()).includes(playerId)) {
        counts.opposites++;
      } else if (fantasyTeam.squad.setters.map(id => id.toString()).includes(playerId)) {
        counts.setters++;
      } else if (fantasyTeam.squad.receivers.map(id => id.toString()).includes(playerId)) {
        counts.receivers++;
      } else if (fantasyTeam.squad.coaches.map(id => id.toString()).includes(playerId)) {
        counts.coaches++;
      }
    });

    return counts;
  };

  // Validar posiciones en el lineup
  const lineupCounts = countPositions(lineup);
  
  if (lineupCounts.liberos > 1) {
    res.status(400).json({
      success: false,
      message: 'No puede haber más de 1 líbero en la alineación titular'
    });
    return;
  }

  if (lineupCounts.middles > 2) {
    res.status(400).json({
      success: false,
      message: 'No puede haber más de 2 middles en la alineación titular'
    });
    return;
  }

  if (lineupCounts.opposites > 1) {
    res.status(400).json({
      success: false,
      message: 'No puede haber más de 1 opuesto en la alineación titular'
    });
    return;
  }

  if (lineupCounts.setters > 1) {
    res.status(400).json({
      success: false,
      message: 'No puede haber más de 1 colocador en la alineación titular'
    });
    return;
  }

  if (lineupCounts.receivers > 2) {
    res.status(400).json({
      success: false,
      message: 'No puede haber más de 2 receptores en la alineación titular'
    });
    return;
  }

  if (lineupCounts.coaches > 1) {
    res.status(400).json({
      success: false,
      message: 'No puede haber más de 1 entrenador en la alineación titular'
    });
    return;
  }

  // Validar que no hay entrenadores en el banquillo
  if (bench && bench.length > 0) {
    const benchCounts = countPositions(bench);
    
    if (benchCounts.coaches > 0) {
      res.status(400).json({
        success: false,
        message: 'No puede haber entrenadores en el banquillo'
      });
      return;
    }
  }

  // Actualizar formación
  fantasyTeam.formation = {
    lineup,
    bench: bench || [],
    captain
  };

  await fantasyTeam.save();

  await fantasyTeam.populate([
    {
      path: 'formation.lineup formation.bench formation.captain',
      populate: { path: 'team', select: 'name shortName logo' }
    }
  ]);

  res.json({
    success: true,
    message: 'Formación actualizada exitosamente',
    data: { formation: fantasyTeam.formation }
  });
});

export const getTeamValue = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leagueId } = req.params;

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

  // Calcular valor total del equipo
  const allPlayerIds = [
    ...fantasyTeam.squad.opposites,
    ...fantasyTeam.squad.liberos,
    ...fantasyTeam.squad.middles, 
    ...fantasyTeam.squad.receivers,
    ...fantasyTeam.squad.setters,
    ...fantasyTeam.squad.coaches
  ];

  const players = await Player.find({ _id: { $in: allPlayerIds } });
  const totalValue = players.reduce((sum, player) => sum + player.marketValue, 0);

  // Actualizar valor en la base de datos
  fantasyTeam.totalValue = totalValue;
  await fantasyTeam.save();

  res.json({
    success: true,
    data: {
      totalValue,
      currentBudget: fantasyTeam.currentBudget,
      availableBudget: fantasyTeam.currentBudget,
      playersCount: players.length
    }
  });
});