// src/services/notificationService.ts - SERVICIO DE NOTIFICACIONES CORREGIDO
import { Server } from 'socket.io';
import FantasyTeam from '@/models/FantasyTeam';
import User from '@/models/User';
import Transfer from '@/models/Transfer';
import Player from '@/models/Player';

export interface NotificationData {
  type: 'market_reset' | 'auction_ending' | 'bid_outbid' | 'offer_received' | 'offer_accepted' | 'offer_rejected' | 'transfer_completed' | 'price_alert';
  title: string;
  message: string;
  data?: any;
  urgency?: 'low' | 'medium' | 'high';
}

export class NotificationService {
  private io: Server;

  constructor(io: Server) {
    this.io = io;
  }

  /**
   * Notifica a un usuario específico
   */
  async notifyUser(userId: string, notification: NotificationData): Promise<void> {
    try {
      // Enviar por WebSocket
      this.io.to(`user_${userId}`).emit('notification', {
        ...notification,
        timestamp: new Date(),
        id: this.generateNotificationId()
      });

      // En un sistema real, también guardarías la notificación en BD
      // await Notification.create({ user: userId, ...notification });
      
    } catch (error) {
      console.error('Error enviando notificación:', error);
    }
  }

  /**
   * Notifica a todos los usuarios de una liga
   */
  async notifyLeague(leagueId: string, notification: NotificationData): Promise<void> {
    try {
      // Obtener todos los usuarios de la liga
      const fantasyTeams = await FantasyTeam.find({ league: leagueId }).populate('user');
      
      for (const team of fantasyTeams) {
        const user = team.user as any;
        if (user) {
          await this.notifyUser(user._id.toString(), notification);
        }
      }
      
    } catch (error) {
      console.error('Error notificando liga:', error);
    }
  }

  /**
   * Notifica sobre subasta que está por terminar
   */
  async notifyAuctionEnding(transferId: string, minutesLeft: number): Promise<void> {
    try {
      const transfer = await Transfer.findById(transferId)
        .populate('league')
        .populate('player')
        .populate('bidders.fantasyTeam');

      if (!transfer) return;

      const league = transfer.league as any;
      const player = transfer.player as any;

      // Notificar a todos los pujadores
      for (const bidder of transfer.bidders) {
        const fantasyTeam = bidder.fantasyTeam as any;
        if (fantasyTeam && fantasyTeam.user) {
          await this.notifyUser(fantasyTeam.user.toString(), {
            type: 'auction_ending',
            title: 'Subasta Terminando',
            message: `La subasta por ${player.name} termina en ${minutesLeft} minutos`,
            data: { 
              transferId,
              playerId: player._id,
              playerName: player.name,
              currentBid: transfer.bidAmount,
              minutesLeft 
            },
            urgency: minutesLeft <= 5 ? 'high' : 'medium'
          });
        }
      }

      // Notificar a toda la liga si quedan pocos minutos
      if (minutesLeft <= 10) {
        await this.notifyLeague(league._id.toString(), {
          type: 'auction_ending',
          title: 'Última Oportunidad',
          message: `¡Subasta por ${player.name} termina en ${minutesLeft} minutos!`,
          data: { 
            transferId,
            playerId: player._id,
            playerName: player.name,
            currentBid: transfer.bidAmount,
            minutesLeft 
          },
          urgency: 'high'
        });
      }
      
    } catch (error) {
      console.error('Error notificando fin de subasta:', error);
    }
  }

  /**
   * Notifica cuando un usuario es superado en una puja
   */
  async notifyBidOutbid(transferId: string, outbidUserId: string, newBidAmount: number): Promise<void> {
    try {
      const transfer = await Transfer.findById(transferId).populate('player');
      const player = transfer?.player as any;

      if (player) {
        await this.notifyUser(outbidUserId, {
          type: 'bid_outbid',
          title: 'Puja Superada',
          message: `Tu puja por ${player.name} ha sido superada. Nueva puja: €${newBidAmount.toLocaleString()}`,
          data: {
            transferId,
            playerId: player._id,
            playerName: player.name,
            newBidAmount,
            yourBid: transfer?.bidders.find(b => 
              (b.fantasyTeam as any).user?.toString() === outbidUserId
            )?.amount
          },
          urgency: 'medium'
        });
      }
      
    } catch (error) {
      console.error('Error notificando puja superada:', error);
    }
  }

  /**
   * Notifica sobre nueva oferta recibida
   */
  async notifyOfferReceived(transferId: string, receiverUserId: string): Promise<void> {
    try {
      const transfer = await Transfer.findById(transferId)
        .populate('player')
        .populate('fromTeam');

      if (!transfer) return;

      const player = transfer.player as any;
      const fromTeam = transfer.fromTeam as any;

      await this.notifyUser(receiverUserId, {
        type: 'offer_received',
        title: 'Nueva Oferta',
        message: `${fromTeam.name} ha hecho una oferta por ${player.name}: €${transfer.price.toLocaleString()}`,
        data: {
          transferId,
          playerId: player._id,
          playerName: player.name,
          offerAmount: transfer.price,
          fromTeamName: fromTeam.name,
          expiresAt: transfer.offerExpiresAt
        },
        urgency: 'medium'
      });
      
    } catch (error) {
      console.error('Error notificando oferta recibida:', error);
    }
  }

  /**
   * Notifica sobre respuesta a oferta
   */
  async notifyOfferResponse(
    transferId: string, 
    offererId: string, 
    response: 'accepted' | 'rejected', 
    counterOffer?: number
  ): Promise<void> {
    try {
      const transfer = await Transfer.findById(transferId)
        .populate('player')
        .populate('toTeam');

      if (!transfer) return;

      const player = transfer.player as any;
      const toTeam = transfer.toTeam as any;

      let message = '';
      let urgency: 'low' | 'medium' | 'high' = 'medium';

      switch (response) {
        case 'accepted':
          message = `¡${toTeam.name} ha aceptado tu oferta por ${player.name}!`;
          urgency = 'high';
          break;
        case 'rejected':
          message = `${toTeam.name} ha rechazado tu oferta por ${player.name}`;
          if (counterOffer) {
            message += ` y ha hecho una contraoferta de €${counterOffer.toLocaleString()}`;
          }
          urgency = 'low';
          break;
      }

      await this.notifyUser(offererId, {
        type: response === 'accepted' ? 'offer_accepted' : 'offer_rejected',
        title: response === 'accepted' ? 'Oferta Aceptada' : 'Oferta Rechazada',
        message,
        data: {
          transferId,
          playerId: player._id,
          playerName: player.name,
          response,
          counterOffer,
          toTeamName: toTeam.name
        },
        urgency
      });
      
    } catch (error) {
      console.error('Error notificando respuesta a oferta:', error);
    }
  }

  /**
   * Notifica sobre transferencia completada
   */
  async notifyTransferCompleted(transferId: string): Promise<void> {
    try {
      const transfer = await Transfer.findById(transferId)
        .populate('player')
        .populate('fromTeam')
        .populate('toTeam');

      if (!transfer) return;

      const player = transfer.player as any;
      const fromTeam = transfer.fromTeam as any;
      const toTeam = transfer.toTeam as any;

      // Notificar al comprador
      if (toTeam && toTeam.user) {
        await this.notifyUser(toTeam.user.toString(), {
          type: 'transfer_completed',
          title: 'Transferencia Completada',
          message: `¡Has fichado a ${player.name} por €${transfer.price.toLocaleString()}!`,
          data: {
            transferId,
            playerId: player._id,
            playerName: player.name,
            price: transfer.price,
            transferType: transfer.transferType
          },
          urgency: 'high'
        });
      }

      // Notificar al vendedor (si existe)
      if (fromTeam && fromTeam.user && fromTeam.user.toString() !== toTeam?.user?.toString()) {
        await this.notifyUser(fromTeam.user.toString(), {
          type: 'transfer_completed',
          title: 'Jugador Vendido',
          message: `Has vendido a ${player.name} por €${transfer.price.toLocaleString()} a ${toTeam.name}`,
          data: {
            transferId,
            playerId: player._id,
            playerName: player.name,
            price: transfer.price,
            toTeamName: toTeam.name,
            transferType: transfer.transferType
          },
          urgency: 'medium'
        });
      }
      
    } catch (error) {
      console.error('Error notificando transferencia completada:', error);
    }
  }

  /**
   * Notifica sobre alerta de precio activada
   */
  async notifyPriceAlert(userId: string, playerId: string, targetPrice: number, currentPrice: number): Promise<void> {
    try {
      const player = await Player.findById(playerId);
      if (!player) return;

      await this.notifyUser(userId, {
        type: 'price_alert',
        title: 'Alerta de Precio',
        message: `${player.name} ha alcanzado tu precio objetivo de €${targetPrice.toLocaleString()} (precio actual: €${currentPrice.toLocaleString()})`,
        data: {
          playerId,
          playerName: player.name,
          targetPrice,
          currentPrice,
          priceChange: currentPrice - targetPrice
        },
        urgency: 'medium'
      });
      
    } catch (error) {
      console.error('Error notificando alerta de precio:', error);
    }
  }

  /**
   * Notifica sobre eventos de cláusula activada
   */
  async notifyClauseActivated(transferId: string): Promise<void> {
    try {
      const transfer = await Transfer.findById(transferId)
        .populate('player')
        .populate('fromTeam')
        .populate('toTeam');

      if (!transfer) return;

      const player = transfer.player as any;
      const fromTeam = transfer.fromTeam as any;
      const toTeam = transfer.toTeam as any;

      // Notificar al equipo que perdió el jugador
      if (fromTeam && fromTeam.user) {
        await this.notifyUser(fromTeam.user.toString(), {
          type: 'transfer_completed',
          title: 'Cláusula Activada',
          message: `${toTeam.name} ha activado la cláusula de ${player.name} por €${transfer.price.toLocaleString()}`,
          data: {
            transferId,
            playerId: player._id,
            playerName: player.name,
            clausePrice: transfer.price,
            toTeamName: toTeam.name,
            transferType: 'clause_activation'
          },
          urgency: 'high'
        });
      }

      // Notificar al equipo que activó la cláusula
      if (toTeam && toTeam.user) {
        await this.notifyUser(toTeam.user.toString(), {
          type: 'transfer_completed',
          title: 'Cláusula Activada',
          message: `Has activado la cláusula de ${player.name} por €${transfer.price.toLocaleString()}`,
          data: {
            transferId,
            playerId: player._id,
            playerName: player.name,
            clausePrice: transfer.price,
            fromTeamName: fromTeam.name,
            transferType: 'clause_activation'
          },
          urgency: 'high'
        });
      }
      
    } catch (error) {
      console.error('Error notificando cláusula activada:', error);
    }
  }

  /**
   * Programa notificaciones para subastas que están por terminar
   */
  async scheduleAuctionEndingNotifications(): Promise<void> {
    try {
      const upcomingAuctions = await Transfer.find({
        isBankMarket: true,
        status: 'pending',
        bidEndTime: {
          $gte: new Date(),
          $lte: new Date(Date.now() + 30 * 60 * 1000) // Próximas 30 minutos
        }
      });

      for (const auction of upcomingAuctions) {
        const timeLeft = Math.floor((auction.bidEndTime!.getTime() - Date.now()) / (60 * 1000));
        
        if ([30, 15, 10, 5, 1].includes(timeLeft)) {
          await this.notifyAuctionEnding(auction.id.toString(), timeLeft);
        }
      }
      
    } catch (error) {
      console.error('Error programando notificaciones de subastas:', error);
    }
  }

  /**
   * Genera un ID único para la notificación
   */
  private generateNotificationId(): string {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Envía notificación push (para futuras implementaciones)
   */
  private async sendPushNotification(userId: string, notification: NotificationData): Promise<void> {
    // Implementar integración con servicio de push notifications (FCM, etc.)
    // Por ahora solo log
    console.log(`Push notification para ${userId}:`, notification.title);
  }

  /**
   * Envía email de notificación (para futuras implementaciones)
   */
  private async sendEmailNotification(userId: string, notification: NotificationData): Promise<void> {
    // Implementar integración con servicio de email
    // Por ahora solo log
    console.log(`Email notification para ${userId}:`, notification.title);
  }
}