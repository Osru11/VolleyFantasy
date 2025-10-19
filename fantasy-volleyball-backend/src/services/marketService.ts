// src/services/marketService.ts - SERVICIO COMPLETO DEL MERCADO
import mongoose from 'mongoose';
import Player from '@/models/Player';
import Transfer from '@/models/Transfer';
import FantasyTeam from '@/models/FantasyTeam';
import League from '@/models/League';
import { IPlayer, IFantasyTeam, ITransfer } from '@/types/market';

export class MarketService {
  
  /**
   * Reinicia el mercado de la banca para una liga específica
   */
  static async resetBankMarket(leagueId: string, marketSettings: any): Promise<void> {
    const league = await League.findById(leagueId);
    if (!league) throw new Error('Liga no encontrada');

    // Cancelar subastas anteriores y devolver dinero
    await this.cancelExpiredAuctions(leagueId);

    // Generar nuevo ID de reset del mercado
    const marketResetId = `${leagueId}_${Date.now()}`;

    // Seleccionar jugadores aleatorios disponibles
    const availablePlayers = await Player.find({
      isAvailable: true,
    _id: { $nin: await this.getOwnedPlayerIds(leagueId) }
    }) as IPlayer[];

    // Seleccionar jugadores aleatorios
    const selectedPlayers = this.selectRandomPlayers(availablePlayers, marketSettings.dailyPlayersCount);

    // Crear transferencias de subasta para cada jugador
    const auctionTransfers = selectedPlayers.map(player => ({
      fantasyTeam: null, // La banca no tiene equipo
      player: player._id,
      league: leagueId,
      transferType: 'auction_bid',
      price: player.marketValue,
      bidAmount: player.marketValue,
      status: 'pending',
      bidEndTime: new Date(Date.now() + marketSettings.auctionDuration * 60 * 60 * 1000),
      isBankMarket: true,
      marketResetId,
      bidders: []
    }));

    await Transfer.insertMany(auctionTransfers);
  }

  /**
   * Obtiene IDs de jugadores ya poseídos en una liga
   */
  public static async getOwnedPlayerIds(leagueId: string): Promise<string[]> {
    const fantasyTeams = await FantasyTeam.find({ league: leagueId });
    const ownedIds: string[] = [];

    fantasyTeams.forEach(team => {
      if (team.squad.liberos) ownedIds.push(team.squad.liberos.toString());
      if (team.squad.middles) ownedIds.push(...team.squad.middles.map(id => id.toString()));
      if (team.squad.setters) ownedIds.push(...team.squad.setters.map(id => id.toString()));
      if (team.squad.receivers) ownedIds.push(...team.squad.receivers.map(id => id.toString()));
      if (team.squad.opposites) ownedIds.push(...team.squad.opposites.map(id => id.toString()));
    });

    return ownedIds;
  }

  /**
   * Selecciona jugadores aleatorios balanceados por posición
   */
  private static selectRandomPlayers(players: IPlayer[], count: number): IPlayer[] {
    const positions = ['LIB', 'CEN', 'SET', 'REC', 'OPP'];
    const playersPerPosition = Math.floor(count / positions.length);
    const selected: IPlayer[] = [];

    positions.forEach(position => {
      const positionPlayers = players.filter(p => p.position === position);
      const shuffled = positionPlayers.sort(() => 0.5 - Math.random());
      selected.push(...shuffled.slice(0, playersPerPosition));
    });

    // Completar con jugadores aleatorios si falta
    const remaining = count - selected.length;
    if (remaining > 0) {
      const remainingPlayers = players.filter(p => !selected.includes(p));
      const shuffled = remainingPlayers.sort(() => 0.5 - Math.random());
      selected.push(...shuffled.slice(0, remaining));
    }

    return selected;
  }

  /**
   * Realiza una puja en el mercado de la banca
   */
  static async placeBid(
    transferId: string, 
    fantasyTeamId: string, 
    bidAmount: number
  ): Promise<{ success: boolean; message: string; data?: any }> {
    
    const transfer = await Transfer.findById(transferId);
    const fantasyTeam = await FantasyTeam.findById(fantasyTeamId);

    if (!transfer || !fantasyTeam) {
      return { success: false, message: 'Transferencia o equipo no encontrado' };
    }

    if (transfer.status !== 'pending' || !transfer.isBankMarket) {
      return { success: false, message: 'Esta subasta no está disponible' };
    }

    if (new Date() > transfer.bidEndTime!) {
      return { success: false, message: 'La subasta ha finalizado' };
    }

    if (bidAmount <= (transfer.bidAmount || 0)) {
      return { success: false, message: 'La puja debe ser mayor a la actual' };
    }

    if (fantasyTeam.currentBudget < bidAmount) {
      return { success: false, message: 'Presupuesto insuficiente' };
    }

    // Devolver dinero al pujador anterior si existe
    if (transfer.highestBidder) {
      const previousBidder = await FantasyTeam.findById(transfer.highestBidder);
      if (previousBidder) {
        previousBidder.currentBudget += transfer.bidAmount || 0;
        await previousBidder.save();
      }
    }

    // Reservar dinero del nuevo pujador
    fantasyTeam.currentBudget -= bidAmount;
    await fantasyTeam.save();

    // Actualizar la transferencia
    transfer.bidAmount = bidAmount;
    transfer.highestBidder = fantasyTeam.id;
    transfer.bidders.push({
      fantasyTeam: fantasyTeam.id,
      amount: bidAmount,
      timestamp: new Date()
    });

    await transfer.save();

    return {
      success: true,
      message: 'Puja realizada exitosamente',
      data: { 
        newBidAmount: bidAmount,
        timeLeft: transfer.bidEndTime!.getTime() - Date.now()
      }
    };
  }

  /**
   * Finaliza subastas expiradas
   */
  static async finalizeBankAuctions(leagueId: string): Promise<void> {
    const expiredAuctions = await Transfer.find({
      league: leagueId,
      isBankMarket: true,
      status: 'pending',
      bidEndTime: { $lte: new Date() }
    }).populate('player highestBidder');

    for (const auction of expiredAuctions) {
      if (auction.highestBidder) {
        // Hay ganador - completar transferencia
        const winnerTeam = auction.highestBidder as any;
        const player = auction.player as any;

        // Añadir jugador al equipo ganador
        await this.addPlayerToSquad(winnerTeam, player);
        
        auction.status = 'completed';
        auction.completedAt = new Date();
        auction.toTeam = winnerTeam._id;
        auction.transferType = 'auction_win';
        
      } else {
        // No hay pujas - marcar como expirada
        auction.status = 'expired';
      }
      
      await auction.save();
    }
  }

  /**
   * Cancela subastas y devuelve dinero
   */
  static async cancelExpiredAuctions(leagueId: string): Promise<void> {
    const activeAuctions = await Transfer.find({
      league: leagueId,
      isBankMarket: true,
      status: 'pending'
    });

    for (const auction of activeAuctions) {
      if (auction.highestBidder && auction.bidAmount) {
        // Devolver dinero al pujador más alto
        const bidder = await FantasyTeam.findById(auction.highestBidder);
        if (bidder) {
          bidder.currentBudget += auction.bidAmount;
          await bidder.save();
        }
      }
      
      auction.status = 'cancelled';
      await auction.save();
    }
  }

  /**
   * Activa la cláusula de un jugador
   */
  static async activateClause(
    playerId: string,
    buyerTeamId: string,
    leagueId: string,
    marketSettings: any
  ): Promise<{ success: boolean; message: string; data?: any }> {
    
    const player = await Player.findById(playerId) as IPlayer;
    const buyerTeam = await FantasyTeam.findById(buyerTeamId) as IFantasyTeam;
    
    if (!player || !buyerTeam) {
      return { success: false, message: 'Jugador o equipo no encontrado' };
    }

    // Verificar cooldown de cláusula
    const recentTransfer = await Transfer.findOne({
      player: playerId,
      league: leagueId,
      status: 'completed',
      clauseCooldownUntil: { $gt: new Date() }
    });

    if (recentTransfer) {
      const hoursLeft = Math.ceil((recentTransfer.clauseCooldownUntil!.getTime() - Date.now()) / (60 * 60 * 1000));
      return { 
        success: false, 
        message: `El jugador tiene cooldown de cláusula por ${hoursLeft} horas más` 
      };
    }

    // Calcular precio de cláusula
    const clausePrice = Math.floor(player.marketValue * marketSettings.clauseMultiplier);

    if (buyerTeam.currentBudget < clausePrice) {
      return { success: false, message: 'Presupuesto insuficiente para activar la cláusula' };
    }

    // Encontrar equipo actual del jugador
    const currentOwner = await FantasyTeam.findOne({
      league: leagueId,
      $or: [
        { 'squad.liberos': playerId },
        { 'squad.middles': playerId },
        { 'squad.setters': playerId },
        { 'squad.receivers': playerId },
        { 'squad.opposites': playerId }
      ]
    }) as IFantasyTeam;

    if (!currentOwner) {
      return { success: false, message: 'El jugador no pertenece a ningún equipo' };
    }

    // Crear transferencia de cláusula
    const transfer = new Transfer({
      fantasyTeam: buyerTeam._id,
      player: player._id,
      league: leagueId,
      transferType: 'clause_activation',
      fromTeam: currentOwner._id,
      toTeam: buyerTeam._id,
      price: clausePrice,
      originalPrice: player.marketValue,
      status: 'completed',
      clauseActivatedAt: new Date(),
      clauseCooldownUntil: new Date(Date.now() + marketSettings.clauseCooldown * 60 * 60 * 1000),
      completedAt: new Date()
    });

    // Remover jugador del equipo actual
    await this.removePlayerFromSquad(currentOwner, player);
    
    // Añadir jugador al equipo comprador
    await this.addPlayerToSquad(buyerTeam, player);
    
    // Actualizar presupuestos
    buyerTeam.currentBudget -= clausePrice;
    currentOwner.currentBudget += clausePrice;

    await Promise.all([
      transfer.save(),
      buyerTeam.save(),
      currentOwner.save()
    ]);

    return {
      success: true,
      message: 'Cláusula activada exitosamente',
      data: { transfer, clausePrice }
    };
  }

  /**
   * Vende un jugador instantáneamente a la banca
   */
  static async instantSell(
    playerId: string,
    fantasyTeamId: string,
    leagueId: string,
    marketSettings: any
  ): Promise<{ success: boolean; message: string; data?: any }> {
    
    const player = await Player.findById(playerId) as IPlayer;
    const fantasyTeam = await FantasyTeam.findById(fantasyTeamId) as IFantasyTeam;
    
    if (!player || !fantasyTeam) {
      return { success: false, message: 'Jugador o equipo no encontrado' };
    }

    // Verificar que el jugador pertenece al equipo
    const ownsPlayer = await this.teamOwnsPlayer(fantasyTeam, playerId);
    if (!ownsPlayer) {
      return { success: false, message: 'El jugador no pertenece a tu equipo' };
    }

    // Calcular precio de venta instantánea
    const sellPrice = Math.floor(player.marketValue * (marketSettings.instantSellPercentage / 100));

    // Crear transferencia
    const transfer = new Transfer({
      fantasyTeam: fantasyTeam._id,
      player: player._id,
      league: leagueId,
      transferType: 'instant_sell',
      fromTeam: fantasyTeam._id,
      toTeam: null, // La banca no tiene equipo
      price: sellPrice,
      originalPrice: player.marketValue,
      status: 'completed',
      completedAt: new Date()
    });

    // Remover jugador del equipo
    await this.removePlayerFromSquad(fantasyTeam, player);
    
    // Actualizar presupuesto
    fantasyTeam.currentBudget += sellPrice;

    await Promise.all([
      transfer.save(),
      fantasyTeam.save()
    ]);

    return {
      success: true,
      message: 'Jugador vendido instantáneamente',
      data: { transfer, sellPrice }
    };
  }

  /**
   * Crea una oferta entre usuarios
   */
  static async createUserOffer(
    playerId: string,
    fromTeamId: string,
    toTeamId: string,
    leagueId: string,
    offerAmount: number,
    marketSettings: any
  ): Promise<{ success: boolean; message: string; data?: any }> {
    
    const player = await Player.findById(playerId);
    const fromTeam = await FantasyTeam.findById(fromTeamId);
    const toTeam = await FantasyTeam.findById(toTeamId) as IFantasyTeam;
    
    if (!player || !fromTeam || !toTeam) {
      return { success: false, message: 'Jugador o equipos no encontrados' };
    }

    // Verificar que el jugador pertenece al equipo vendedor
    const ownsPlayer = await this.teamOwnsPlayer(toTeam, playerId);
    if (!ownsPlayer) {
      return { success: false, message: 'El jugador no pertenece al equipo especificado' };
    }

    // Verificar precio mínimo (valor de mercado)
    if (offerAmount < player.marketValue) {
      return { success: false, message: 'La oferta no puede ser inferior al valor de mercado' };
    }

    // Verificar variación permitida
    const maxVariation = player.marketValue * (marketSettings.leagueOfferVariation / 100);
    const maxPrice = player.marketValue + maxVariation;
    
    if (offerAmount > maxPrice) {
      return { 
        success: false, 
        message: `La oferta no puede superar ${maxPrice} (${marketSettings.leagueOfferVariation}% sobre el valor de mercado)` 
      };
    }

    if (fromTeam.currentBudget < offerAmount) {
      return { success: false, message: 'Presupuesto insuficiente' };
    }

    // Crear oferta
    const transfer = new Transfer({
      fantasyTeam: fromTeam._id,
      player: player._id,
      league: leagueId,
      transferType: 'user_offer',
      fromTeam: fromTeam._id,
      toTeam: toTeam._id,
      price: offerAmount,
      originalPrice: player.marketValue,
      status: 'pending',
      offerExpiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000) // 48 horas
    });

    await transfer.save();

    return {
      success: true,
      message: 'Oferta creada exitosamente',
      data: { transfer }
    };
  }

  /**
   * Acepta o rechaza una oferta entre usuarios
   */
  static async respondToOffer(
    transferId: string,
    fantasyTeamId: string,
    action: 'accept' | 'reject' | 'counter',
    counterAmount?: number
  ): Promise<{ success: boolean; message: string; data?: any }> {
    
    const transfer = await Transfer.findById(transferId).populate('player fromTeam');
    const fantasyTeam = await FantasyTeam.findById(fantasyTeamId) as IFantasyTeam;

    if (!transfer || !fantasyTeam) {
      return { success: false, message: 'Transferencia o equipo no encontrado' };
    }

    if (transfer.toTeam?.toString() !== fantasyTeamId) {
      return { success: false, message: 'No tienes permisos para responder a esta oferta' };
    }

    if (transfer.status !== 'pending') {
      return { success: false, message: 'Esta oferta ya no está disponible' };
    }

    if (new Date() > transfer.offerExpiresAt!) {
      transfer.status = 'expired';
      await transfer.save();
      return { success: false, message: 'La oferta ha expirado' };
    }

    const player = transfer.player as any;
    const buyerTeam = transfer.fromTeam as any;

    switch (action) {
      case 'accept':
        // Verificar que el comprador aún tiene presupuesto
        const currentBuyer = await FantasyTeam.findById(buyerTeam._id) as IFantasyTeam;
        if (!currentBuyer || currentBuyer.currentBudget < transfer.price) {
          return { success: false, message: 'El comprador ya no tiene presupuesto suficiente' };
        }

        // Realizar transferencia
        await this.removePlayerFromSquad(fantasyTeam, player);
        await this.addPlayerToSquad(currentBuyer, player);
        
        // Actualizar presupuestos
        currentBuyer.currentBudget -= transfer.price;
        fantasyTeam.currentBudget += transfer.price;
        
        transfer.status = 'completed';
        transfer.completedAt = new Date();
        
        await Promise.all([
          transfer.save(),
          currentBuyer.save(),
          fantasyTeam.save()
        ]);

        return {
          success: true,
          message: 'Oferta aceptada exitosamente',
          data: { transfer }
        };

      case 'reject':
        transfer.status = 'rejected';
        transfer.rejectedAt = new Date();
        transfer.rejectionReason = 'Rechazada por el propietario';
        await transfer.save();

        return {
          success: true,
          message: 'Oferta rechazada',
          data: { transfer }
        };

      case 'counter':
        if (!counterAmount || counterAmount <= 0) {
          return { success: false, message: 'Monto de contraoferta inválido' };
        }

        transfer.counterOffer = counterAmount;
        await transfer.save();

        return {
          success: true,
          message: 'Contraoferta realizada',
          data: { transfer, counterOffer: counterAmount }
        };

      default:
        return { success: false, message: 'Acción no válida' };
    }
  }

  /**
   * Actualiza el precio de un jugador basado en actividad del mercado
   */
  static async updatePlayerPrice(playerId: string, action: 'transfer_in' | 'transfer_out'): Promise<void> {
    const player = await Player.findById(playerId);
    if (!player) return;

    // Calcular factor de cambio basado en transferencias recientes
    const recentTransfers = await Transfer.countDocuments({
      player: playerId,
      status: 'completed',
      completedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Última semana
    });

    let priceChange = 0;
    if (action === 'transfer_in') {
      // Aumentar precio si hay mucha demanda
      priceChange = Math.floor(player.marketValue * (recentTransfers * 0.02)); // 2% por transferencia
    } else {
      // Disminuir precio si se vende mucho
      priceChange = -Math.floor(player.marketValue * (recentTransfers * 0.01)); // 1% por venta
    }

    // Limitar cambios drásticos
    const maxChange = Math.floor(player.marketValue * 0.1); // Máximo 10%
    priceChange = Math.max(-maxChange, Math.min(maxChange, priceChange));

    player.marketValue += priceChange;
    player.marketValue = Math.max(1000, player.marketValue); // Precio mínimo

    await player.save();
  }

  /**
   * Añade un jugador al squad según su posición
   */
  public static async addPlayerToSquad(fantasyTeam: IFantasyTeam, player: IPlayer): Promise<void> {
    switch (player.position) {
      case 'LIB':
        fantasyTeam.squad.liberos = player.id;
        break;
      case 'CEN':
        if (!fantasyTeam.squad.middles) fantasyTeam.squad.middles = [];
        fantasyTeam.squad.middles.push(player.id);
        break;
      case 'SET':
        if (!fantasyTeam.squad.setters) fantasyTeam.squad.setters = [];
        fantasyTeam.squad.setters.push(player.id);
        break;
      case 'REC':
        if (!fantasyTeam.squad.receivers) fantasyTeam.squad.receivers = [];
        fantasyTeam.squad.receivers.push(player.id);
        break;
      case 'OPP':
        if (!fantasyTeam.squad.opposites) fantasyTeam.squad.opposites = [];
        fantasyTeam.squad.opposites.push(player.id);
        break;
    }
  }

  /**
   * Remueve un jugador del squad
   */
  public static async removePlayerFromSquad(fantasyTeam: IFantasyTeam, player: IPlayer): Promise<void> {
    const playerId = player.id.toString();
    
    switch (player.position) {
      case 'LIB':
        if (fantasyTeam.squad.liberos?.toString() === playerId) {
          fantasyTeam.squad.liberos = undefined;
        }
        break;
      case 'CEN':
        if (fantasyTeam.squad.middles) {
          fantasyTeam.squad.middles = fantasyTeam.squad.middles.filter(
            id => id.toString() !== playerId
          );
        }
        break;
      case 'SET':
        if (fantasyTeam.squad.setters) {
          fantasyTeam.squad.setters = fantasyTeam.squad.setters.filter(
            id => id.toString() !== playerId
          );
        }
        break;
      case 'REC':
        if (fantasyTeam.squad.receivers) {
          fantasyTeam.squad.receivers = fantasyTeam.squad.receivers.filter(
            id => id.toString() !== playerId
          );
        }
        break;
      case 'OPP':
        if (fantasyTeam.squad.opposites) {
          fantasyTeam.squad.opposites = fantasyTeam.squad.opposites.filter(
            id => id.toString() !== playerId
          );
        }
        break;
    }
  }

  /**
   * Verifica si un equipo posee un jugador específico
   */
  public static async teamOwnsPlayer(fantasyTeam: IFantasyTeam, playerId: string): Promise<boolean> {
    const allPlayerIds = [
      ...(fantasyTeam.squad.liberos ? [fantasyTeam.squad.liberos.toString()] : []),
      ...(fantasyTeam.squad.middles || []).map(id => id.toString()),
      ...(fantasyTeam.squad.setters || []).map(id => id.toString()),
      ...(fantasyTeam.squad.receivers || []).map(id => id.toString()),
      ...(fantasyTeam.squad.opposites || []).map(id => id.toString())
    ];

    return allPlayerIds.includes(playerId);
  }

  /**
   * Obtiene ofertas pendientes para un equipo
   */
  static async getPendingOffers(fantasyTeamId: string, leagueId: string): Promise<ITransfer[]> {
    return await Transfer.find({
      toTeam: fantasyTeamId,
      league: leagueId,
      transferType: 'user_offer',
      status: 'pending',
      offerExpiresAt: { $gt: new Date() }
    }).populate('player fromTeam');
  }

  /**
   * Obtiene el mercado de la banca activo
   */
  static async getBankMarket(leagueId: string): Promise<ITransfer[]> {
    return await Transfer.find({
      league: leagueId,
      isBankMarket: true,
      status: 'pending',
      bidEndTime: { $gt: new Date() }
    }).populate('player').sort({ bidEndTime: 1 });
  }

  /**
   * Obtiene jugadores en venta por usuarios
   */
  static async getUserMarket(leagueId: string, filters: any = {}): Promise<ITransfer[]> {
    const matchStage: any = {
      league: leagueId,
      transferType: 'market_sell',
      status: 'pending',
      isBankMarket: false
    };

    return await Transfer.find(matchStage)
      .populate('player fromTeam')
      .sort({ createdAt: -1 });
  }

  /**
   * Verifica límites de posición antes de una transferencia
   */
  static async checkPositionLimits(
    fantasyTeam: IFantasyTeam, 
    playerPosition: string
  ): Promise<{ success: boolean; message?: string }> {
    
    const positionLimits = {
      'LIB': 1,
      'CEN': 4,
      'SET': 4,
      'REC': 4,
      'OPP': 4
    };

    const currentCount = await this.getPositionCount(fantasyTeam, playerPosition);
    
    if (currentCount >= positionLimits[playerPosition as keyof typeof positionLimits]) {
      return {
        success: false,
        message: `Ya tienes el máximo de jugadores en la posición ${playerPosition}`
      };
    }

    return { success: true };
  }

  /**
   * Cuenta jugadores en una posición específica
   */
  private static async getPositionCount(fantasyTeam: IFantasyTeam, position: string): Promise<number> {
    const allPlayerIds = [
      ...(fantasyTeam.squad.liberos ? [fantasyTeam.squad.liberos] : []),
      ...(fantasyTeam.squad.middles || []),
      ...(fantasyTeam.squad.setters || []),
      ...(fantasyTeam.squad.receivers || []),
      ...(fantasyTeam.squad.opposites || [])
    ];

    if (allPlayerIds.length === 0) return 0;

    return await Player.countDocuments({
      _id: { $in: allPlayerIds },
      position: position
    });
  }

  /**
   * Limpia ofertas expiradas
   */
  static async cleanExpiredOffers(): Promise<void> {
    const expiredOffers = await Transfer.find({
      transferType: 'user_offer',
      status: 'pending',
      offerExpiresAt: { $lte: new Date() }
    });

    for (const offer of expiredOffers) {
      offer.status = 'expired';
      await offer.save();
    }
  }

  /**
   * Obtiene estadísticas del mercado
   */
  static async getMarketStats(leagueId: string): Promise<any> {
    const [
      totalTransfers,
      avgPrice,
      mostExpensive,
      recentActivity
    ] = await Promise.all([
      Transfer.countDocuments({ league: leagueId, status: 'completed' }),
      Transfer.aggregate([
        { $match: { league: new mongoose.Types.ObjectId(leagueId), status: 'completed' } },
        { $group: { _id: null, avgPrice: { $avg: '$price' } } }
      ]),
      Transfer.findOne({ league: leagueId, status: 'completed' })
        .sort({ price: -1 })
        .populate('player'),
      Transfer.countDocuments({
        league: leagueId,
        status: 'completed',
        completedAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      })
    ]);

    return {
      totalTransfers,
      averagePrice: avgPrice[0]?.avgPrice || 0,
      mostExpensiveTransfer: mostExpensive,
      last24hActivity: recentActivity
    };
  }
}