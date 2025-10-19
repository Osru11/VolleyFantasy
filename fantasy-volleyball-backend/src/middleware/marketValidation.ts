// src/middleware/marketValidation.ts - VALIDACIONES ESPECÍFICAS DEL MERCADO
import { Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import Player from '@/models/Player';
import Transfer from '@/models/Transfer';
import FantasyTeam from '@/models/FantasyTeam';
import League from '@/models/League';
import { AuthenticatedRequest } from './auth';

// ==================== VALIDACIONES DE ENTRADA ====================

export const validateBidRequest = [
  body('transferId').isMongoId().withMessage('ID de transferencia inválido'),
  body('bidAmount').isNumeric().isFloat({ min: 1000 }).withMessage('Monto de puja inválido (mínimo 1000)'),
  body('leagueId').isMongoId().withMessage('ID de liga inválido'),
  
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }
    next();
    return;
  }
];

export const validateOfferRequest = [
  body('playerId').isMongoId().withMessage('ID de jugador inválido'),
  body('targetTeamId').isMongoId().withMessage('ID de equipo objetivo inválido'),
  body('offerAmount').isNumeric().isFloat({ min: 1000 }).withMessage('Monto de oferta inválido'),
  body('leagueId').isMongoId().withMessage('ID de liga inválido'),
  
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }
    next();
    return;
  }
];

export const validateSellRequest = [
  body('playerId').isMongoId().withMessage('ID de jugador inválido'),
  body('leagueId').isMongoId().withMessage('ID de liga inválido'),
  body('sellType').optional().isIn(['instant', 'market']).withMessage('Tipo de venta inválido'),
  body('askingPrice').optional().isNumeric().isFloat({ min: 1000 }).withMessage('Precio solicitado inválido'),
  
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Datos de entrada inválidos',
        errors: errors.array()
      });
    }
    next();
    return;
  }
];

export const validateMarketQuery = [
  param('leagueId').isMongoId().withMessage('ID de liga inválido'),
  query('page').optional().isInt({ min: 1 }).withMessage('Página inválida'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Límite inválido'),
  query('position').optional().isIn(['LIB', 'CEN', 'SET', 'REC', 'OPP']).withMessage('Posición inválida'),
  query('minPrice').optional().isNumeric().withMessage('Precio mínimo inválido'),
  query('maxPrice').optional().isNumeric().withMessage('Precio máximo inválido'),
  
  (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Parámetros de consulta inválidos',
        errors: errors.array()
      });
    }
    next();
    return;
  }
];

// ==================== MIDDLEWARE DE VERIFICACIONES ====================

/**
 * Verifica que la liga esté activa y tenga mercado habilitado
 */
export const verifyActiveMarket = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const leagueId = req.body.leagueId || req.params.leagueId;
    
    const league = await League.findById(leagueId);
    
    if (!league) {
      res.status(404).json({
        success: false,
        message: 'Liga no encontrada'
      });
      return;
    }

    const now = new Date();
    if (now < league.startDate || now > league.endDate) {
      res.status(400).json({
        success: false,
        message: 'El mercado de esta liga no está disponible fuera de la temporada'
      });
      return;
    }

    // Agregar liga al request
    (req as any).league = league;
    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando estado de la liga'
    });
  }
};

/**
 * Verifica que el jugador exista y esté disponible
 */
export const verifyPlayerExists = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const playerId = req.body.playerId || req.params.playerId;
    
    const player = await Player.findById(playerId).populate('team');
    
    if (!player) {
      res.status(404).json({
        success: false,
        message: 'Jugador no encontrado'
      });
      return;
    }

    // Agregar jugador al request
    (req as any).player = player;
    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando jugador'
    });
  }
};

/**
 * Verifica que la transferencia exista y esté en estado válido
 */
export const verifyTransferExists = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const transferId = req.body.transferId || req.params.transferId;
    
    const transfer = await Transfer.findById(transferId)
      .populate('player fromTeam toTeam');
    
    if (!transfer) {
      res.status(404).json({
        success: false,
        message: 'Transferencia no encontrada'
      });
      return;
    }

    // Agregar transferencia al request
    (req as any).transfer = transfer;
    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando transferencia'
    });
  }
};

/**
 * Verifica que el usuario tenga presupuesto suficiente
 */
export const verifyBudget = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const fantasyTeam = (req as any).fantasyTeam;
    const requiredAmount = req.body.bidAmount || req.body.offerAmount || req.body.price;
    
    if (!fantasyTeam || !requiredAmount) {
      return next(); // Dejar que otros middleware manejen estos errores
    }

    if (fantasyTeam.currentBudget < requiredAmount) {
      res.status(400).json({
        success: false,
        message: `Presupuesto insuficiente. Tienes €${fantasyTeam.currentBudget.toLocaleString()}, necesitas €${requiredAmount.toLocaleString()}`,
        data: {
          currentBudget: fantasyTeam.currentBudget,
          requiredAmount,
          shortfall: requiredAmount - fantasyTeam.currentBudget
        }
      });
      return;
    }

    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando presupuesto'
    });
  }
};

/**
 * Verifica que el usuario tenga un equipo en la liga especificada
 */
export const verifyTeamInLeague = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Usuario no autenticado'
      });
      return;
    }

    const leagueId = req.body.leagueId || req.params.leagueId;
    
    const fantasyTeam = await FantasyTeam.findOne({
      user: req.user.id,
      league: leagueId
    });

    if (!fantasyTeam) {
      res.status(404).json({
        success: false,
        message: 'No tienes un equipo en esta liga'
      });
      return;
    }

    // Agregar equipo al request para uso posterior
    (req as any).fantasyTeam = fantasyTeam;
    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando equipo en liga'
    });
  }
};

/**
 * Verifica límites de posición antes de añadir jugador
 */
export const verifyPositionLimits = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const fantasyTeam = (req as any).fantasyTeam;
    const player = (req as any).player;
    
    if (!fantasyTeam || !player) {
      return next(); // Dejar que otros middleware manejen estos errores
    }

    const positionLimits = {
      'LIB': 1,
      'CEN': 4,
      'SET': 4,
      'REC': 4,
      'OPP': 4
    };

    // Contar jugadores actuales en la posición
    let currentCount = 0;
    switch (player.position) {
      case 'LIB':
        currentCount = fantasyTeam.squad.liberos ? 1 : 0;
        break;
      case 'CEN':
        currentCount = fantasyTeam.squad.middles?.length || 0;
        break;
      case 'SET':
        currentCount = fantasyTeam.squad.setters?.length || 0;
        break;
      case 'REC':
        currentCount = fantasyTeam.squad.receivers?.length || 0;
        break;
      case 'OPP':
        currentCount = fantasyTeam.squad.opposites?.length || 0;
        break;
    }

    const maxAllowed = positionLimits[player.position as keyof typeof positionLimits];
    
    if (currentCount >= maxAllowed) {
      res.status(400).json({
        success: false,
        message: `Ya tienes el máximo de jugadores en la posición ${player.position} (${currentCount}/${maxAllowed})`,
        data: {
          position: player.position,
          currentCount,
          maxAllowed
        }
      });
      return;
    }

    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando límites de posición'
    });
  }
};

/**
 * Verifica que el usuario sea propietario del jugador
 */
export const verifyPlayerOwnership = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const fantasyTeam = (req as any).fantasyTeam;
    const playerId = req.body.playerId || req.params.playerId;
    
    if (!fantasyTeam || !playerId) {
      return next();
    }

    // Verificar si el jugador está en el squad
    const allPlayerIds = [
      ...(fantasyTeam.squad.liberos ? [fantasyTeam.squad.liberos.toString()] : []),
      ...(fantasyTeam.squad.middles || []).map((id: any) => id.toString()),
      ...(fantasyTeam.squad.setters || []).map((id: any) => id.toString()),
      ...(fantasyTeam.squad.receivers || []).map((id: any) => id.toString()),
      ...(fantasyTeam.squad.opposites || []).map((id: any) => id.toString())
    ];

    if (!allPlayerIds.includes(playerId)) {
      res.status(403).json({
        success: false,
        message: 'El jugador no pertenece a tu equipo'
      });
      return;
    }

    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando propiedad del jugador'
    });
  }
};

/**
 * Verifica cooldown de cláusula
 */
export const verifyClauseCooldown = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const playerId = req.body.playerId || req.params.playerId;
    const leagueId = req.body.leagueId || req.params.leagueId;
    
    const recentTransfer = await Transfer.findOne({
      player: playerId,
      league: leagueId,
      status: 'completed',
      clauseCooldownUntil: { $gt: new Date() }
    });

    if (recentTransfer) {
      const hoursLeft = Math.ceil(
        (recentTransfer.clauseCooldownUntil!.getTime() - Date.now()) / (60 * 60 * 1000)
      );
      
      res.status(400).json({
        success: false,
        message: `El jugador tiene cooldown de cláusula por ${hoursLeft} horas más`,
        data: {
          cooldownUntil: recentTransfer.clauseCooldownUntil,
          hoursLeft
        }
      });
      return;
    }

    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando cooldown de cláusula'
    });
  }
};

/**
 * Verifica que la transferencia esté disponible para puja
 */
export const verifyAuctionAvailable = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const transfer = (req as any).transfer;
    
    if (!transfer) {
      return next();
    }

    if (transfer.transferType !== 'auction_bid' || !transfer.isBankMarket) {
      res.status(400).json({
        success: false,
        message: 'Esta transferencia no es una subasta del banco'
      });
      return;
    }

    if (transfer.status !== 'pending') {
      res.status(400).json({
        success: false,
        message: 'Esta subasta ya no está disponible'
      });
      return;
    }

    if (new Date() > transfer.bidEndTime) {
      res.status(400).json({
        success: false,
        message: 'Esta subasta ha finalizado'
      });
      return;
    }

    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando disponibilidad de subasta'
    });
  }
};

/**
 * Verifica que la puja sea válida (mayor a la actual)
 */
export const verifyBidAmount = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const transfer = (req as any).transfer;
    const league = (req as any).league;
    const bidAmount = req.body.bidAmount;
    
    if (!transfer || !league || !bidAmount) {
      return next();
    }

    const currentBid = transfer.bidAmount || transfer.price;
    const minIncrement = league.marketSettings.maxBidIncrease || 5000;
    const minNextBid = currentBid + minIncrement;

    if (bidAmount < minNextBid) {
      res.status(400).json({
        success: false,
        message: `La puja debe ser al menos €${minNextBid.toLocaleString()} (incremento mínimo: €${minIncrement.toLocaleString()})`,
        data: {
          currentBid,
          minIncrement,
          minNextBid,
          yourBid: bidAmount
        }
      });
      return;
    }

    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando monto de puja'
    });
  }
};

/**
 * Verifica que no sea el propio jugador del usuario
 */
export const verifyNotOwnPlayer = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const fantasyTeam = (req as any).fantasyTeam;
    const playerId = req.body.playerId || req.params.playerId;
    
    if (!fantasyTeam || !playerId) {
      return next();
    }

    // Verificar si el jugador está en el squad del usuario
    const allPlayerIds = [
      ...(fantasyTeam.squad.liberos ? [fantasyTeam.squad.liberos.toString()] : []),
      ...(fantasyTeam.squad.middles || []).map((id: any) => id.toString()),
      ...(fantasyTeam.squad.setters || []).map((id: any) => id.toString()),
      ...(fantasyTeam.squad.receivers || []).map((id: any) => id.toString()),
      ...(fantasyTeam.squad.opposites || []).map((id: any) => id.toString())
    ];

    if (allPlayerIds.includes(playerId)) {
      res.status(400).json({
        success: false,
        message: 'No puedes hacer ofertas por tus propios jugadores'
      });
      return;
    }

    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando propiedad del jugador'
    });
  }
};

/**
 * Verifica límites de ofertas diarias por usuario
 */
export const verifyDailyOfferLimit = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      return next();
    }

    const fantasyTeam = (req as any).fantasyTeam;
    const dailyLimit = 10; // Máximo 10 ofertas por día

    const todayOffers = await Transfer.countDocuments({
      fromTeam: fantasyTeam._id,
      transferType: 'user_offer',
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });

    if (todayOffers >= dailyLimit) {
      res.status(429).json({
        success: false,
        message: `Has alcanzado el límite diario de ofertas (${dailyLimit}). Intenta mañana.`,
        data: {
          dailyLimit,
          currentOffers: todayOffers,
          resetTime: new Date(Date.now() + 24 * 60 * 60 * 1000)
        }
      });
      return;
    }

    next();
    
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error verificando límite diario de ofertas'
    });
  }
};

// ==================== MIDDLEWARE COMBINADOS ====================

/**
 * Middleware completo para operaciones de compra
 */
export const validatePurchase = [
  verifyTeamInLeague,
  verifyActiveMarket,
  verifyPlayerExists,
  verifyNotOwnPlayer,
  verifyPositionLimits,
  verifyBudget
];

/**
 * Middleware completo para operaciones de venta
 */
export const validateSale = [
  verifyTeamInLeague,
  verifyActiveMarket,
  verifyPlayerExists,
  verifyPlayerOwnership
];

/**
 * Middleware completo para pujas en subastas
 */
export const validateBid = [
  ...validateBidRequest,
  verifyTeamInLeague,
  verifyActiveMarket,
  verifyTransferExists,
  verifyAuctionAvailable,
  verifyBidAmount,
  verifyBudget
];

/**
 * Middleware completo para ofertas entre usuarios
 */
export const validateUserOffer = [
  ...validateOfferRequest,
  verifyTeamInLeague,
  verifyActiveMarket,
  verifyPlayerExists,
  verifyNotOwnPlayer,
  verifyDailyOfferLimit,
  verifyBudget
];

/**
 * Middleware completo para activación de cláusulas
 */
export const validateClauseActivation = [
  verifyTeamInLeague,
  verifyActiveMarket,
  verifyPlayerExists,
  verifyNotOwnPlayer,
  verifyClauseCooldown,
  verifyPositionLimits,
  verifyBudget
];

// ==================== HELPERS ====================

/**
 * Formatea errores de validación para respuesta
 */
export const formatValidationErrors = (errors: any[]): string[] => {
  return errors.map(error => `${error.param}: ${error.msg}`);
};

/**
 * Middleware para logging de operaciones del mercado
 */
export const logMarketOperation = (operationType: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userId = req.user?.id;
    const playerId = req.body.playerId || req.params.playerId;
    const amount = req.body.bidAmount || req.body.offerAmount || req.body.price;
    
    console.log(`📊 Market Operation: ${operationType}`, {
      userId,
      playerId,
      amount,
      timestamp: new Date(),
      ip: req.ip
    });
    
    next();
  };
};