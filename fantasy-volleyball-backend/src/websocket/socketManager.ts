// src/websocket/socketManager.ts
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '@/config';
import User from '@/models/User';

export interface AuthenticatedSocket extends Socket {
  userId?: string;
}

export interface BidData {
  transferId: string;
  bidAmount: number;
  leagueId: string;
  bidderName: string;
}

export class SocketManager {
  private io: Server;
  private userSockets: Map<string, string> = new Map();

  constructor(io: Server) {
    this.io = io;
    this.setupSocketHandlers();
  }

  private setupSocketHandlers(): void {
    this.io.use(this.authenticateSocket.bind(this));
    
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      console.log('Cliente conectado:', socket.id);
      
      const userId = socket.userId;
      if (userId) {
        // Unir el socket al room del usuario
        socket.join(`user_${userId}`);
        this.userSockets.set(userId, socket.id);
        
        console.log(`Usuario ${userId} conectado al WebSocket`);
      }

      // Unirse a rooms de ligas
      socket.on('join_league', (leagueId: string) => {
        socket.join(`league_${leagueId}`);
        console.log(`Socket ${socket.id} se unió a liga ${leagueId}`);
      });

      // Salir de rooms de ligas
      socket.on('leave_league', (leagueId: string) => {
        socket.leave(`league_${leagueId}`);
        console.log(`Socket ${socket.id} salió de liga ${leagueId}`);
      });

      // Manejar pujas en tiempo real
      socket.on('place_bid', async (data: BidData) => {
        try {
          // Validar y procesar la puja
          // Notificar a otros usuarios de la liga sobre la nueva puja
          this.io.to(`league_${data.leagueId}`).emit('bid_update', {
            transferId: data.transferId,
            newBidAmount: data.bidAmount,
            bidderName: data.bidderName,
            timestamp: new Date()
          });
        } catch (error) {
          socket.emit('bid_error', { message: 'Error procesando puja' });
        }
      });

      // Manejar ofertas directas
      socket.on('make_offer', async (offerData) => {
        try {
          // Notificar al propietario del jugador
          socket.to(`user_${offerData.toUserId}`).emit('new_offer', {
            ...offerData,
            timestamp: new Date()
          });
        } catch (error) {
          socket.emit('offer_error', { message: 'Error enviando oferta' });
        }
      });

      // Manejar respuesta a ofertas
      socket.on('respond_offer', async (responseData) => {
        try {
          // Notificar al usuario que hizo la oferta
          socket.to(`user_${responseData.offererId}`).emit('offer_response', {
            ...responseData,
            timestamp: new Date()
          });
        } catch (error) {
          socket.emit('response_error', { message: 'Error respondiendo oferta' });
        }
      });

      // Manejar desconexión
      socket.on('disconnect', () => {
        console.log('Cliente desconectado:', socket.id);
        
        if (userId) {
          this.userSockets.delete(userId);
        }
      });
    });
  }

  private async authenticateSocket(socket: any, next: Function) {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Token de autenticación requerido'));
      }

      const decoded = jwt.verify(token, config.jwtSecret) as any;
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return next(new Error('Token de autenticación inválido'));
      }

      socket.userId = user.id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication failed'));
    }
  }

  private handleConnection(socket: Socket) {
    const userId = (socket as any).userId;
    console.log(`🔌 Usuario conectado: ${userId}`);

    // Guardar conexión
    this.userSockets.set(userId, socket.id);

    // Unirse a salas personales
    socket.join(`user_${userId}`);

    // Handlers de eventos
    this.setupUserEventHandlers(socket);

    socket.on('disconnect', () => {
      this.handleDisconnection(socket);
    });
  }

  private setupUserEventHandlers(socket: Socket) {
    const userId = (socket as any).userId;

    // Unirse a liga
    socket.on('join_league', (leagueId: string) => {
      socket.join(`league_${leagueId}`);
      console.log(`👥 Usuario ${userId} se unió a liga ${leagueId}`);
    });

    // Abandonar liga
    socket.on('leave_league', (leagueId: string) => {
      socket.leave(`league_${leagueId}`);
      console.log(`👋 Usuario ${userId} abandonó liga ${leagueId}`);
    });

    // Seguir transferencia
    socket.on('watch_transfer', (transferId: string) => {
      socket.join(`transfer_${transferId}`);
      console.log(`👀 Usuario ${userId} siguiendo transferencia ${transferId}`);
    });

    // Dejar de seguir transferencia
    socket.on('unwatch_transfer', (transferId: string) => {
      socket.leave(`transfer_${transferId}`);
    });

    // Seguir jugador
    socket.on('watch_player', (playerId: string) => {
      socket.join(`player_${playerId}`);
    });

    // Dejar de seguir jugador
    socket.on('unwatch_player', (playerId: string) => {
      socket.leave(`player_${playerId}`);
    });

    // Ping/Pong para mantener conexión
    socket.on('ping', () => {
      socket.emit('pong');
    });
  }

  private handleDisconnection(socket: Socket) {
    const userId = (socket as any).userId;
    console.log(`🔌 Usuario desconectado: ${userId}`);
    
    this.userSockets.delete(userId);
  }

  // Métodos públicos para emitir eventos
  public emitToUser(userId: string, event: string, data: any) {
    this.io.to(`user_${userId}`).emit(event, data);
  }

  public emitToLeague(leagueId: string, event: string, data: any) {
    this.io.to(`league_${leagueId}`).emit(event, data);
  }

  public emitToTransferWatchers(transferId: string, event: string, data: any) {
    this.io.to(`transfer_${transferId}`).emit(event, data);
  }

  public emitToPlayerWatchers(playerId: string, event: string, data: any) {
    this.io.to(`player_${playerId}`).emit(event, data);
  }

  public broadcastToAll(event: string, data: any) {
    this.io.emit(event, data);
  }

  public getConnectedUsers(): string[] {
    return Array.from(this.userSockets.keys());
  }

  public isUserConnected(userId: string): boolean {
    return this.userSockets.has(userId);
  }
  /**
   * Obtiene el socket ID de un usuario
   */
  public getUserSocketId(userId: string): string | undefined {
    return this.userSockets.get(userId);
  }

  /**
   * Verifica si un usuario está conectado
   */
  public isUserOnline(userId: string): boolean {
    return this.userSockets.has(userId);
  }

  /**
   * Obtiene estadísticas de conexiones
   */
  public getConnectionStats(): { total: number, authenticated: number } {
    return {
      total: this.io.sockets.sockets.size,
      authenticated: this.userSockets.size
    };
  }

  /**
   * Emite evento a todos los usuarios conectados
   */
  public broadcast(event: string, data: any): void {
    this.io.emit(event, data);
  }

  /**
   * Lista de usuarios online en una liga
   */
  public getOnlineUsersInLeague(leagueId: string): string[] {
    const room = this.io.sockets.adapter.rooms.get(`league_${leagueId}`);
    if (!room) return [];

    const onlineUserIds: string[] = [];
    for (const [userId, socketId] of this.userSockets.entries()) {
      if (room.has(socketId)) {
        onlineUserIds.push(userId);
      }
    }
    return onlineUserIds;
  }
}