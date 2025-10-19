// src/controllers/transferController.ts - COMPLETO CON TODAS LAS FUNCIONALIDADES
import { Request, Response , NextFunction } from 'express';
import Transfer from '@/models/Transfer';
import Player from '@/models/Player';
import FantasyTeam from '@/models/FantasyTeam';
import League from '@/models/League';
import { asyncHandler } from '@/middleware/errorHandler';
import { AuthenticatedRequest } from '@/middleware/auth';
import { MarketService } from '@/services/marketService';
import { nextTick } from 'process';
import { IPlayer } from '@/types/market';

// ==================== COMPRAS DEL MERCADO DE LA BANCA ====================

/**
 * Realiza una puja en el mercado de la banca
 */
export const placeBid = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const { transferId, bidAmount } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  const fantasyTeam = await FantasyTeam.findOne({
    user: req.user.id,
    league: req.body.leagueId
  });

  if (!fantasyTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo fantasy no encontrado'
    });
    return;
  }

  const result = await MarketService.placeBid(transferId, fantasyTeam.id, bidAmount);
  
  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

/**
 * Obtiene el mercado activo de la banca (subastas)
 */
export const getBankMarket = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  
  const auctions = await MarketService.getBankMarket(leagueId);
  
  res.json({
    success: true,
    data: { auctions }
  });
});

// ==================== COMPRAS ENTRE USUARIOS ====================

/**
 * Compra un jugador que está en venta por otro usuario
 */
/*Compra un jugador que está en venta por otro usuario*/
export const buyFromUser = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const { transferId, leagueId } = req.body;
  
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  // Tipado explícito para las consultas
  const transfer = await Transfer.findById(transferId).populate('player') as any;
  const buyerTeam = await FantasyTeam.findOne({ 
    user: req.user.id, 
    league: leagueId 
  }) as any;

  if (!transfer || !buyerTeam) {
    res.status(404).json({
      success: false,
      message: 'Transferencia o equipo no encontrado'
    });
    return;
  }

  if (transfer.transferType !== 'market_sell' || transfer.status !== 'pending') {
    res.status(400).json({
      success: false,
      message: 'Este jugador no está disponible para compra directa'
    });
    return;
  }

  const player = transfer.player as any;

  // Verificar presupuesto
  if (buyerTeam.currentBudget < transfer.price) {
    res.status(400).json({
      success: false,
      message: 'Presupuesto insuficiente'
    });
    return;
  }

  // Verificar límites de posición
  const positionCheck = await MarketService.checkPositionLimits(buyerTeam, player.position);
  if (!positionCheck.success) {
    res.status(400).json({
      success: false,
      message: positionCheck.message
    });
    return;
  }

  // Obtener equipo vendedor - Tipado explícito
  const sellerTeam = await FantasyTeam.findById(transfer.fromTeam) as any;
  if (!sellerTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo vendedor no encontrado'
    });
    return;
  }

  // Realizar transferencia
  await MarketService.addPlayerToSquad(buyerTeam, player);
  await MarketService.removePlayerFromSquad(sellerTeam, player);

  // Actualizar presupuestos
  buyerTeam.currentBudget -= transfer.price;
  sellerTeam.currentBudget += transfer.price;

  // Completar transferencia - Asegurar que _id existe
  transfer.toTeam = buyerTeam._id;
  transfer.status = 'completed';
  transfer.completedAt = new Date();

  await Promise.all([
    transfer.save(),
    buyerTeam.save(),
    sellerTeam.save()
  ]);

  // Actualizar precio del jugador
  await MarketService.updatePlayerPrice(player.id || player._id, 'transfer_in');

  res.json({
    success: true,
    message: 'Jugador comprado exitosamente',
    data: {
      transfer,
      newBudget: buyerTeam.currentBudget
    }
  });
});

/**
 * Activa la cláusula de un jugador
 */
export const activateClause = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { playerId, leagueId } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  const buyerTeam = await FantasyTeam.findOne({
    user: req.user.id,
    league: leagueId
  });

  if (!buyerTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo fantasy no encontrado'
    });
    return;
  }

  // Obtener configuración de la liga
  const league = await League.findById(leagueId);
  if (!league) {
    res.status(404).json({
      success: false,
      message: 'Liga no encontrada'
    });
    return;
  }

  const result = await MarketService.activateClause(
    playerId,
    buyerTeam.id,
    leagueId,
    league.marketSettings
  );

  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

/**
 * Crea una oferta por un jugador de otro usuario
 */
export const makeUserOffer = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const { playerId, targetTeamId, offerAmount, leagueId } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  const fromTeam = await FantasyTeam.findOne({
    user: req.user.id,
    league: leagueId
  });

  if (!fromTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo fantasy no encontrado'
    });
    return;
  }

  // Obtener configuración de la liga
  const league = await League.findById(leagueId);
  if (!league) {
    res.status(404).json({
      success: false,
      message: 'Liga no encontrada'
    });
    return;
  }

  const result = await MarketService.createUserOffer(
    playerId,
    fromTeam.id,
    targetTeamId,
    leagueId,
    offerAmount,
    league.marketSettings
  );

  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

/**
 * Responde a una oferta (aceptar, rechazar, contraoferta)
 */
export const respondToOffer = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { transferId, action, counterAmount } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  // Encontrar el equipo del usuario
  const fantasyTeam = await FantasyTeam.findOne({ user: req.user.id });
  if (!fantasyTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo fantasy no encontrado'
    });
    return;
  }

  const result = await MarketService.respondToOffer(
    transferId,
    fantasyTeam.id,
    action,
    counterAmount
  );

  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

// ==================== VENTAS ====================

/**
 * Vende un jugador instantáneamente a la banca
 */
export const instantSell = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const { playerId, leagueId } = req.body;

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

  // Obtener configuración de la liga
  const league = await League.findById(leagueId);
  if (!league) {
    res.status(404).json({
      success: false,
      message: 'Liga no encontrada'
    });
    return;
  }

  const result = await MarketService.instantSell(
    playerId,
    fantasyTeam.id,
    leagueId,
    league.marketSettings
  );

  if (result.success) {
    res.json(result);
  } else {
    res.status(400).json(result);
  }
});

/**
 * Pone un jugador en venta esperando ofertas
 */
export const putPlayerForSale = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const { playerId, askingPrice, leagueId } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  const player = await Player.findById(playerId);
  const fantasyTeam = await FantasyTeam.findOne({ 
    user: req.user.id, 
    league: leagueId 
  }) as any;

  if (!player || !fantasyTeam) {
    res.status(404).json({
      success: false,
      message: 'Jugador o equipo no encontrado'
    });
    return;
  }

  // Verificar que el jugador pertenece al equipo
  const ownsPlayer = await MarketService.teamOwnsPlayer(fantasyTeam, playerId);
  if (!ownsPlayer) {
    res.status(400).json({
      success: false,
      message: 'El jugador no pertenece a tu equipo'
    });
    return;
  }

  // Verificar que no esté ya en venta
  const existingSale = await Transfer.findOne({
    player: playerId,
    fromTeam: fantasyTeam._id,
    status: 'pending',
    transferType: 'market_sell'
  });

  if (existingSale) {
    res.status(400).json({
      success: false,
      message: 'El jugador ya está en venta'
    });
    return;
  }

  const salePrice = askingPrice || player.marketValue;

  // Crear transferencia de venta
  const transfer = new Transfer({
    fantasyTeam: fantasyTeam._id,
    player: player._id,
    league: leagueId,
    transferType: 'market_sell',
    price: salePrice,
    status: 'pending',
    originalPrice: player.marketValue,
    fromTeam: fantasyTeam._id,
    isBankMarket: false
  });

  await transfer.save();

  res.json({
    success: true,
    message: 'Jugador puesto en venta exitosamente',
    data: { transfer }
  });
});

/**
 * Cancela una venta activa
 */
export const cancelSale = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { transferId } = req.params;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  const transfer = await Transfer.findById(transferId);
  const fantasyTeam = await FantasyTeam.findOne({ user: req.user.id });

  if (!transfer || !fantasyTeam) {
    res.status(404).json({
      success: false,
      message: 'Transferencia o equipo no encontrado'
    });
    return;
  }

  if (transfer.fromTeam?.toString() !== fantasyTeam.id) {
    res.status(403).json({
      success: false,
      message: 'No tienes permisos para cancelar esta venta'
    });
    return;
  }

  if (transfer.status !== 'pending') {
    res.status(400).json({
      success: false,
      message: 'Solo se pueden cancelar ventas pendientes'
    });
    return;
  }

  transfer.status = 'cancelled';
  await transfer.save();

  res.json({
    success: true,
    message: 'Venta cancelada exitosamente',
    data: { transfer }
  });
});

// ==================== MERCADO Y CONSULTAS ====================

/**
 * Obtiene el mercado de transferencias completo
 */
export const getTransferMarket = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const {
    page = 1,
    limit = 20,
    position,
    minPrice,
    maxPrice,
    sortBy = 'price',
    sortOrder = 'asc',
    marketType = 'all' // 'bank', 'users', 'all'
  } = req.query;

  const matchStage: any = { 
    league: leagueId,
    status: 'pending'
  };

  // Filtrar por tipo de mercado
  if (marketType === 'bank') {
    matchStage.isBankMarket = true;
    matchStage.transferType = 'auction_bid';
  } else if (marketType === 'users') {
    matchStage.isBankMarket = false;
    matchStage.transferType = 'market_sell';
  } else {
    matchStage.$or = [
      { isBankMarket: true, transferType: 'auction_bid' },
      { isBankMarket: false, transferType: 'market_sell' }
    ];
  }

  const sortOptions: Record<string, 1 | -1> = {};
  sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

  const pipeline: any[] = [
    { $match: matchStage },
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
      $lookup: {
        from: 'teams',
        localField: 'playerData.team',
        foreignField: '_id',
        as: 'teamData'
      }
    },
    { $unwind: '$teamData' },
    {
      $lookup: {
        from: 'fantasyteams',
        localField: 'fromTeam',
        foreignField: '_id',
        as: 'sellerData'
      }
    }
  ];

  // Filtros adicionales
  if (position) {
    pipeline.push({ $match: { 'playerData.position': position } });
  }
  if (minPrice) {
    pipeline.push({ $match: { price: { $gte: Number(minPrice) } } });
  }
  if (maxPrice) {
    pipeline.push({ $match: { price: { $lte: Number(maxPrice) } } });
  }

  // Ordenamiento y paginación
  pipeline.push({ $sort: sortOptions });
  pipeline.push({ $skip: (Number(page) - 1) * Number(limit) });
  pipeline.push({ $limit: Number(limit) });

  const transfers = await Transfer.aggregate(pipeline);
  const total = await Transfer.countDocuments(matchStage);

  res.json({
    success: true,
    data: {
      transfers,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalTransfers: total,
        hasMore: Number(page) * Number(limit) < total
      }
    }
  });
});

/**
 * Obtiene ofertas pendientes para el usuario
 */
export const getMyOffers = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { type = 'all' } = req.query; // 'received', 'sent', 'all'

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

  let matchStage: any = {
    league: leagueId,
    transferType: 'user_offer',
    status: 'pending',
    offerExpiresAt: { $gt: new Date() }
  };

  if (type === 'received') {
    matchStage.toTeam = fantasyTeam._id;
  } else if (type === 'sent') {
    matchStage.fromTeam = fantasyTeam._id;
  } else {
    matchStage.$or = [
      { toTeam: fantasyTeam._id },
      { fromTeam: fantasyTeam._id }
    ];
  }

  const offers = await Transfer.find(matchStage)
    .populate('player fromTeam toTeam')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: { offers }
  });
});

/**
 * Obtiene historial de transferencias del usuario
 */
export const getMyTransferHistory = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { page = 1, limit = 20 } = req.query;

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

  const transfers = await Transfer.find({
    $or: [
      { fromTeam: fantasyTeam._id },
      { toTeam: fantasyTeam._id }
    ],
    league: leagueId,
    status: { $in: ['completed', 'rejected', 'expired'] }
  })
  .populate('player fromTeam toTeam')
  .sort({ completedAt: -1, createdAt: -1 })
  .skip((Number(page) - 1) * Number(limit))
  .limit(Number(limit));

  const total = await Transfer.countDocuments({
    $or: [
      { fromTeam: fantasyTeam._id },
      { toTeam: fantasyTeam._id }
    ],
    league: leagueId,
    status: { $in: ['completed', 'rejected', 'expired'] }
  });

  res.json({
    success: true,
    data: {
      transfers,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalTransfers: total
      }
    }
  });
});

/**
 * Obtiene detalles de una transferencia específica
 */
export const getTransferDetails = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { transferId } = req.params;

  const transfer = await Transfer.findById(transferId)
    .populate('player fromTeam toTeam highestBidder')
    .populate({
      path: 'bidders.fantasyTeam',
      select: 'name user'
    });

  if (!transfer) {
    res.status(404).json({
      success: false,
      message: 'Transferencia no encontrada'
    });
    return;
  }

  res.json({
    success: true,
    data: { transfer }
  });
});

/**
 * Obtiene estadísticas del mercado
 */
export const getMarketStats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { leagueId } = req.params;

  const stats = await MarketService.getMarketStats(leagueId);

  res.json({
    success: true,
    data: { stats }
  });
});

/**
 * Obtiene jugadores disponibles para ofertas (no propios)
 */
export const getAvailableForOffers = asyncHandler(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leagueId } = req.params;
  const { position, minPrice, maxPrice, page = 1, limit = 20 } = req.query;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  const myTeam = await FantasyTeam.findOne({
    user: req.user.id,
    league: leagueId
  });

  if (!myTeam) {
    res.status(404).json({
      success: false,
      message: 'Equipo fantasy no encontrado'
    });
    return;
  }

  // Obtener jugadores de otros equipos
  const otherTeams = await FantasyTeam.find({
    league: leagueId,
    _id: { $ne: myTeam._id }
  }).populate('squad.liberos squad.middles squad.setters squad.receivers squad.opposites');

  const availablePlayers: any[] = [];

  for (const team of otherTeams) {
    const teamPlayers = [
      ...(team.squad.liberos ? [team.squad.liberos] : []),
      ...(team.squad.middles || []),
      ...(team.squad.setters || []),
      ...(team.squad.receivers || []),
      ...(team.squad.opposites || [])
    ];

    for (const playerId of teamPlayers) {
      const playerData = await Player.findById(playerId);
      if (playerData) {
        // Verificar filtros
        if (position && playerData.position !== position) continue;
        if (minPrice && playerData.marketValue < Number(minPrice)) continue;
        if (maxPrice && playerData.marketValue > Number(maxPrice)) continue;

        availablePlayers.push({
          player: playerData,
          currentOwner: team,
          clausePrice: Math.floor(playerData.marketValue * 2) // Ejemplo: cláusula x2
        });
      }
    }
  }

  // Paginación
  const startIndex = (Number(page) - 1) * Number(limit);
  const paginatedPlayers = availablePlayers.slice(startIndex, startIndex + Number(limit));

  res.json({
    success: true,
    data: {
      players: paginatedPlayers,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(availablePlayers.length / Number(limit)),
        totalPlayers: availablePlayers.length
      }
    }
  });
});

// ==================== FUNCIONES AUXILIARES ====================

/**
 * Verifica el estado de cooldown de cláusula para un jugador
 */
export const checkClauseCooldown = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { playerId, leagueId } = req.params;

  const recentTransfer = await Transfer.findOne({
    player: playerId,
    league: leagueId,
    status: 'completed',
    clauseCooldownUntil: { $gt: new Date() }
  });

  const isInCooldown = !!recentTransfer;
  const cooldownUntil = recentTransfer?.clauseCooldownUntil;

  res.json({
    success: true,
    data: {
      isInCooldown,
      cooldownUntil,
      hoursLeft: cooldownUntil ? Math.ceil((cooldownUntil.getTime() - Date.now()) / (60 * 60 * 1000)) : 0
    }
  });
});

/**
 * Obtiene el precio de cláusula para un jugador
 */
export const getClausePrice = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { playerId, leagueId } = req.params;

  const player = await Player.findById(playerId);
  const league = await League.findById(leagueId);

  if (!player || !league) {
    res.status(404).json({
      success: false,
      message: 'Jugador o liga no encontrado'
    });
    return;
  }

  const clausePrice = Math.floor(player.marketValue * league.marketSettings.clauseMultiplier);

  res.json({
    success: true,
    data: {
      playerId,
      marketValue: player.marketValue,
      clausePrice,
      clauseMultiplier: league.marketSettings.clauseMultiplier
    }
  });
});

// ==================== FUNCIONES LEGACY (ACTUALIZADAS) ====================

/**
 * Compra directa del mercado - ACTUALIZADA
 */
export const buyPlayer = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const { transferId, leagueId } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  // Redirigir a la función correcta según el tipo de transferencia
  const transfer = await Transfer.findById(transferId);
  
  if (!transfer) {
    res.status(404).json({
      success: false,
      message: 'Transferencia no encontrada'
    });
    return;
  }

  if (transfer.isBankMarket && transfer.transferType === 'auction_bid') {
    // Es una subasta del banco - no se puede comprar directamente
    res.status(400).json({
      success: false,
      message: 'Este jugador está en subasta. Debes hacer una puja.'
    });
    return;
  }

  if (!transfer.isBankMarket && transfer.transferType === 'market_sell') {
    // Es una venta de usuario - usar buyFromUser
    req.body.transferId = transferId;
    return buyFromUser(req, res, next);
  }

  res.status(400).json({
    success: false,
    message: 'Tipo de transferencia no válido para compra directa'
  });
});

/**
 * Venta de jugador - ACTUALIZADA
 */
export const sellPlayer = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const { playerId, leagueId, sellType = 'market', askingPrice } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  if (sellType === 'instant') {
    // Venta instantánea a la banca
    req.body.playerId = playerId;
    req.body.leagueId = leagueId;
    return instantSell(req, res, next);
  } else {
    // Poner en venta en el mercado
    req.body.playerId = playerId;
    req.body.leagueId = leagueId;
    req.body.askingPrice = askingPrice;
    return putPlayerForSale(req, res, next);
  }
});

/**
 * Hacer oferta - ACTUALIZADA para distinguir tipos
 */
export const makeOffer = asyncHandler(async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  const { transferId, bidAmount, playerId, targetTeamId, offerAmount, leagueId } = req.body;

  if (!req.user) {
    res.status(401).json({
      success: false,
      message: 'Usuario no autenticado'
    });
    return;
  }

  // Si hay transferId, es una puja en subasta
  if (transferId && bidAmount) {
    req.body.transferId = transferId;
    req.body.bidAmount = bidAmount;
    return placeBid(req, res, next);
  }

  // Si hay playerId y targetTeamId, es una oferta entre usuarios
  if (playerId && targetTeamId && offerAmount) {
    req.body.playerId = playerId;
    req.body.targetTeamId = targetTeamId;
    req.body.offerAmount = offerAmount;
    req.body.leagueId = leagueId;
    return makeUserOffer(req, res, next);
  }

  res.status(400).json({
    success: false,
    message: 'Parámetros de oferta inválidos'
  });
});