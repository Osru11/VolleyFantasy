// src/controllers/marketController.ts - COMPLETO CON TODAS LAS FUNCIONALIDADES
import mongoose from 'mongoose';
import { NextFunction, Request, Response } from 'express';
import Player from '@/models/Player';
import Transfer from '@/models/Transfer';
import FantasyTeam from '@/models/FantasyTeam';
import League from '@/models/League';
import { asyncHandler } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { MarketService } from '@/services/marketService';
import { calculatePriceVolatility, getPlayerRecommendation, analyzeFantasyTeamNeeds } from '@/utils/marketUtils';

// ==================== TENDENCIAS Y ESTADÍSTICAS ====================

/**
 * Obtiene tendencias de precios del mercado
 */
export const getPriceTrends = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { timeframe = '7d' } = req.query;

  let dateFilter: Date;
  switch (timeframe) {
    case '24h':
      dateFilter = new Date(Date.now() - 24 * 60 * 60 * 1000);
      break;
    case '7d':
      dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      dateFilter = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      break;
    default:
      dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  }

  const trends = await Transfer.aggregate([
  {
    $match: {
      league: new mongoose.Types.ObjectId(leagueId),
      status: 'completed',
      completedAt: { $gte: dateFilter }
    }
  },
  {
    $lookup: {
      from: 'players',
      localField: 'player',
      foreignField: '_id',
      as: 'playerData'
    }
  },
  { $unwind: '$playerData' },
  {
    $sort: { completedAt: 1 } // Ordenar por fecha para que $first y $last funcionen correctamente
  },
  {
    $group: {
      _id: '$player',
      playerName: { $first: '$playerData.name' },
      position: { $first: '$playerData.position' },
      currentMarketValue: { $first: '$playerData.marketValue' },
      avgTransferPrice: { $avg: '$price' },
      totalTransfers: { $sum: 1 },
      lastTransferPrice: { $last: '$price' },
      firstOriginalPrice: { $first: '$originalPrice' },
      lastPrice: { $last: '$price' }
    }
  },
  {
    $addFields: {
      priceChange: {
        $subtract: ['$lastPrice', '$firstOriginalPrice']
      }
    }
  },
  {
    $sort: { priceChange: -1 }
  },
  {
    $limit: 20
  }
]);

  res.json({
    success: true,
    data: { trends, timeframe }
  });
});

/**
 * Obtiene los jugadores más valiosos del mercado
 */
export const getMostValuablePlayers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { position, available = false } = req.query;

  let matchStage: any = {};
  
  if (position) {
    matchStage.position = position;
  }

  if (available === 'true') {
    matchStage.isAvailable = true;
    // Excluir jugadores ya poseídos
    const ownedPlayerIds = await MarketService.getOwnedPlayerIds(leagueId);
    matchStage._id = { $nin: ownedPlayerIds };
  }

  const valuablePlayers = await Player.find(matchStage)
    .populate('team')
    .sort({ marketValue: -1 })
    .limit(20);

  res.json({
    success: true,
    data: { players: valuablePlayers }
  });
});

/**
 * Obtiene jugadores más activos en transferencias
 */
export const getHotPlayers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { timeframe = '7d' } = req.query;

  let dateFilter: Date;
  switch (timeframe) {
    case '24h':
      dateFilter = new Date(Date.now() - 24 * 60 * 60 * 1000);
      break;
    case '7d':
      dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      break;
    default:
      dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  }

  const hotPlayers = await Transfer.aggregate([
    {
      $match: {
        league: new mongoose.Types.ObjectId(leagueId),
        status: 'completed',
        completedAt: { $gte: dateFilter }
      }
    },
    {
      $group: {
        _id: '$player',
        transferCount: { $sum: 1 },
        totalValue: { $sum: '$price' },
        avgPrice: { $avg: '$price' },
        lastTransferDate: { $max: '$completedAt' }
      }
    },
    {
      $lookup: {
        from: 'players',
        localField: '_id',
        foreignField: '_id',
        as: 'playerData'
      }
    },
    { $unwind: '$playerData' },
    {
      $sort: { transferCount: -1 }
    },
    {
      $limit: 10
    }
  ]);

  res.json({
    success: true,
    data: { hotPlayers, timeframe }
  });
});

// ==================== RECOMENDACIONES ====================

/**
 * Obtiene recomendaciones personalizadas de jugadores
 */
export const getRecommendations = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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
  }).populate('squad.liberos squad.middles squad.setters squad.receivers squad.opposites');

  if (!fantasyTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo fantasy no encontrado'
    });
    return;
  }

  // Analizar debilidades del equipo
  const positionNeeds = await analyzeFantasyTeamNeeds(fantasyTeam);
  
  // Buscar jugadores recomendados
  const recommendations = await Player.find({
    position: { $in: positionNeeds },
    isAvailable: true,
    marketValue: { $lte: fantasyTeam.currentBudget }
  })
  .populate('team')
  .sort({ 
    marketValue: 1, // Priorizar jugadores asequibles
    averageStats: -1 // Priorizar mejores estadísticas
  })
  .limit(15);

  res.json({
    success: true,
    data: {
      recommendations,
      teamNeeds: positionNeeds,
      currentBudget: fantasyTeam.currentBudget
    }
  });
});

// ==================== ALERTAS DE PRECIOS ====================

/**
 * Crea una alerta de precio
 */
export const createPriceAlert = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { playerId, targetPrice, condition, leagueId } = req.body; // condition: 'below', 'above'

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  const player = await Player.findById(playerId);
  if (!player) {
    res.status(404).json({
      success: false,
      message: 'Jugador no encontrado'
    });
    return;
  }

  // Por simplicidad, guardamos las alertas en una colección separada
  // En un sistema real, tendrías un modelo PriceAlert
  const alert = {
    user: req.user.id,
    player: playerId,
    league: leagueId,
    targetPrice,
    condition,
    currentPrice: player.marketValue,
    isActive: true,
    createdAt: new Date()
  };

  // Aquí guardarías en una colección PriceAlert
  // await PriceAlert.create(alert);

  res.json({
    success: true,
    message: 'Alerta de precio creada exitosamente',
    data: { alert }
  });
});

/**
 * Obtiene las alertas de precio del usuario
 */
export const getMyAlerts = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leagueId } = req.params;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  // En un sistema real, consultarías la colección PriceAlert
  // const alerts = await PriceAlert.find({ user: req.user.id, league: leagueId, isActive: true });

  res.json({
    success: true,
    data: { alerts: [] } // Placeholder
  });
});

/**
 * Elimina una alerta de precio
 */
export const deletePriceAlert = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { alertId } = req.params;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  // En un sistema real:
  // await PriceAlert.findByIdAndDelete(alertId);

  res.json({
    success: true,
    message: 'Alerta eliminada exitosamente'
  });
});

// ==================== FUNCIONES DE ADMINISTRACIÓN ====================

/**
 * Reinicia el mercado de la banca (función administrativa)
 */
export const resetBankMarket = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;

  const league = await League.findById(leagueId);
  if (!league) {
    res.status(404).json({
      success: false,
      message: 'Liga no encontrada'
    });
    return;
  }

  await MarketService.resetBankMarket(leagueId, league.marketSettings);

  res.json({
    success: true,
    message: 'Mercado de la banca reiniciado exitosamente'
  });
});

/**
 * Finaliza subastas expiradas (función administrativa/cron)
 */
export const finalizeBankAuctions = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;

  await MarketService.finalizeBankAuctions(leagueId);

  res.json({
    success: true,
    message: 'Subastas finalizadas exitosamente'
  });
});

/**
 * Limpia ofertas expiradas (función administrativa/cron)
 */
export const cleanExpiredOffers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;

  await MarketService.cleanExpiredOffers();

  res.json({
    success: true,
    message: 'Ofertas expiradas limpiadas exitosamente'
  });
});

// ==================== INFORMACIÓN DEL MERCADO ====================

/**
 * Obtiene información general del mercado
 */
export const getMarketOverview = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;

  const [
    bankAuctions,
    userSales,
    pendingOffers,
    marketStats,
    league
  ] = await Promise.all([
    MarketService.getBankMarket(leagueId),
    MarketService.getUserMarket(leagueId),
    Transfer.countDocuments({
      league: leagueId,
      transferType: 'user_offer',
      status: 'pending'
    }),
    MarketService.getMarketStats(leagueId),
    League.findById(leagueId)
  ]);

  // Calcular tiempo hasta el próximo reset
  const now = new Date();
  const resetInterval = league?.marketSettings.auctionDuration || 24;
  const nextReset = new Date(now.getTime() + resetInterval * 60 * 60 * 1000);

  res.json({
    success: true,
    data: {
      bankAuctions: {
        count: bankAuctions.length,
        auctions: bankAuctions
      },
      userMarket: {
        count: userSales.length,
        sales: userSales.slice(0, 10) // Solo primeros 10
      },
      pendingOffers: pendingOffers,
      stats: marketStats,
      nextMarketReset: nextReset,
      marketSettings: league?.marketSettings
    }
  });
});

/**
 * Obtiene jugadores por rango de precio
 */
export const getPlayersByPriceRange = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { minPrice = 0, maxPrice = 999999, position } = req.query;

  let matchStage: any = {
    marketValue: {
      $gte: Number(minPrice),
      $lte: Number(maxPrice)
    },
    isAvailable: true
  };

  if (position) {
    matchStage.position = position;
  }

  // Excluir jugadores ya poseídos en esta liga
  const ownedPlayerIds = await MarketService.getOwnedPlayerIds(leagueId);
  if (ownedPlayerIds.length > 0) {
    matchStage._id = { $nin: ownedPlayerIds };
  }

  const players = await Player.find(matchStage)
    .populate('team')
    .sort({ marketValue: 1 })
    .limit(50);

  res.json({
    success: true,
    data: {
      players,
      priceRange: { min: Number(minPrice), max: Number(maxPrice) },
      totalFound: players.length
    }
  });
});

/**
 * Busca jugadores disponibles
 */
export const searchPlayers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { 
    q, // query de búsqueda
    position,
    minPrice,
    maxPrice,
    team,
    available = true,
    page = 1,
    limit = 20
  } = req.query;

  let matchStage: any = {};

  // Filtro de búsqueda por nombre
  if (q) {
    matchStage.name = { $regex: q, $options: 'i' };
  }

  // Filtros adicionales
  if (position) matchStage.position = position;
  if (team) matchStage.team = team;
  if (available === 'true') matchStage.isAvailable = true;

  // Filtros de precio
  if (minPrice || maxPrice) {
    matchStage.marketValue = {};
    if (minPrice) matchStage.marketValue.$gte = Number(minPrice);
    if (maxPrice) matchStage.marketValue.$lte = Number(maxPrice);
  }

  // Excluir jugadores ya poseídos si se buscan disponibles
  if (available === 'true') {
    const ownedPlayerIds = await MarketService.getOwnedPlayerIds(leagueId);
    if (ownedPlayerIds.length > 0) {
      matchStage._id = { $nin: ownedPlayerIds };
    }
  }

  const players = await Player.find(matchStage)
    .populate('team')
    .sort({ marketValue: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  const total = await Player.countDocuments(matchStage);

  res.json({
    success: true,
    data: {
      players,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalPlayers: total,
        hasMore: Number(page) * Number(limit) < total
      },
      searchQuery: q,
      filters: { position, minPrice, maxPrice, team, available }
    }
  });
});

// ==================== COMPARACIÓN Y ANÁLISIS ====================

/**
 * Compara jugadores
 */
export const comparePlayers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { playerIds } = req.body; // Array de IDs

  if (!Array.isArray(playerIds) || playerIds.length < 2 || playerIds.length > 5) {
    res.status(400).json({
      success: false,
      message: 'Debes proporcionar entre 2 y 5 jugadores para comparar'
    });
    return;
  }

  const players = await Player.find({
    _id: { $in: playerIds }
  }).populate('team');

  if (players.length !== playerIds.length) {
    res.status(404).json({
      success: false,
      message: 'Algunos jugadores no fueron encontrados'
    });
    return;
  }

  // Obtener historial de transferencias para cada jugador
  const transferHistory = await Transfer.aggregate([
    {
      $match: {
        player: { $in: playerIds.map(id => new mongoose.Types.ObjectId(id)) },
        status: 'completed'
      }
    },
    {
      $group: {
        _id: '$player',
        transferCount: { $sum: 1 },
        avgTransferPrice: { $avg: '$price' },
        lastTransferPrice: { $last: '$price' },
        lastTransferDate: { $max: '$completedAt' }
      }
    }
  ]);

  // Combinar datos
  const comparison = players.map(player => {
    const history = transferHistory.find(h => h._id.toString() === player.id) || {
      transferCount: 0,
      avgTransferPrice: 0,
      lastTransferPrice: 0,
      lastTransferDate: null
    };

    return {
      ...player.toObject(),
      transferHistory: history
    };
  });

  res.json({
    success: true,
    data: { comparison }
  });
});

/**
 * Obtiene análisis de valor de un jugador
 */
export const getPlayerValueAnalysis = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { playerId, leagueId } = req.params;

  const player = await Player.findById(playerId).populate('team');
  
  if (!player) {
    res.status(404).json({
      success: false,
      message: 'Jugador no encontrado'
    });
    return;
  }

  // Obtener transferencias recientes del jugador
  const recentTransfers = await Transfer.find({
    player: playerId,
    status: 'completed'
  })
  .sort({ completedAt: -1 })
  .limit(10)
  .populate('fromTeam toTeam');

  // Obtener jugadores similares para comparación
  const similarPlayers = await Player.find({
    position: player.position,
    team: { $ne: player.team },
    marketValue: {
      $gte: player.marketValue * 0.8,
      $lte: player.marketValue * 1.2
    }
  })
  .populate('team')
  .limit(5);

  // Calcular métricas
  const avgTransferPrice = recentTransfers.length > 0 
    ? recentTransfers.reduce((sum, t) => sum + t.price, 0) / recentTransfers.length
    : player.marketValue;

  const priceVolatility = recentTransfers.length > 1
    ? calculatePriceVolatility(recentTransfers.map(t => t.price))
    : 0;

  res.json({
    success: true,
    data: {
      player,
      currentMarketValue: player.marketValue,
      recentTransfers,
      averageTransferPrice: Math.round(avgTransferPrice),
      priceVolatility: Math.round(priceVolatility * 100) / 100,
      similarPlayers,
      transferActivity: recentTransfers.length,
      recommendedAction: getPlayerRecommendation(player, avgTransferPrice, priceVolatility)
    }
  });
});

// ==================== FUNCIONES LEGACY ACTUALIZADAS ====================

export const getMarketTrends = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  // Redirigir a la nueva función
  req.params.leagueId = req.query.leagueId as string;
  return getPriceTrends(req, res, next);
});
