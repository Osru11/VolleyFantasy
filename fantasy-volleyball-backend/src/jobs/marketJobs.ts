// src/jobs/marketJobs.ts - TRABAJOS PROGRAMADOS DEL MERCADO
import cron from 'node-cron';
import League from '@/models/League';
import Player from '@/models/Player'; 
import Transfer from '@/models/Transfer'; 
import { MarketService } from '@/services/marketService';
import { NotificationService } from '@/services/notificationService';

export class MarketJobs {
  private notificationService: NotificationService;

  constructor(notificationService: NotificationService) {
    this.notificationService = notificationService;
  }

  /**
   * Inicia todos los trabajos programados del mercado
   */
  public startAllJobs(): void {
    this.startMarketResetJob();
    this.startAuctionFinalizationJob();
    this.startOfferCleanupJob();
    this.startPriceUpdateJob();
  }

  /**
   * Reinicia el mercado de la banca cada X horas según configuración
   */
  private startMarketResetJob(): void {
    // Ejecutar cada hora para verificar si alguna liga necesita reset
    cron.schedule('0 * * * *', async () => {
      try {
        console.log('🔄 Verificando mercados que necesitan reset...');
        
        const leagues = await League.find({ isActive: true });
        
        for (const league of leagues) {
          await this.checkAndResetMarket(league);
        }
        
      } catch (error) {
        console.error('❌ Error en market reset job:', error);
      }
    });

    console.log('✅ Market Reset Job iniciado - cada hora');
  }

  /**
   * Verifica y reinicia el mercado si es necesario
   */
  private async checkAndResetMarket(league: any): Promise<void> {
    const auctionDuration = league.marketSettings.auctionDuration || 24; // horas
    const lastReset = league.lastMarketReset || new Date(0);
    const nextReset = new Date(lastReset.getTime() + auctionDuration * 60 * 60 * 1000);
    
    if (new Date() >= nextReset) {
      console.log(`🏪 Reiniciando mercado para liga: ${league.name}`);
      
      // Finalizar subastas actuales
      await MarketService.finalizeBankAuctions(league.id);
      
      // Reiniciar mercado con nuevos jugadores
      await MarketService.resetBankMarket(league.id, league.marketSettings);
      
      // Actualizar fecha de último reset
      league.lastMarketReset = new Date();
      await league.save();
      
      // Notificar a usuarios de la liga
      await this.notificationService.notifyLeague(league.id, {
        type: 'market_reset',
        title: 'Mercado Reiniciado',
        message: `¡Nuevos jugadores disponibles en el mercado de ${league.name}!`,
        data: { leagueId: league.id }
      });
      
      console.log(`✅ Mercado reiniciado para liga: ${league.name}`);
    }
  }

  /**
   * Finaliza subastas que han expirado cada 5 minutos
   */
  private startAuctionFinalizationJob(): void {
    cron.schedule('*/5 * * * *', async () => {
      try {
        console.log('⏰ Finalizando subastas expiradas...');
        
        const leagues = await League.find({ isActive: true });
        
        for (const league of leagues) {
          await MarketService.finalizeBankAuctions(league.id);
        }
        
      } catch (error) {
        console.error('❌ Error en auction finalization job:', error);
      }
    });

    console.log('✅ Auction Finalization Job iniciado - cada 5 minutos');
  }

  /**
   * Limpia ofertas expiradas cada hora
   */
  private startOfferCleanupJob(): void {
    cron.schedule('0 * * * *', async () => {
      try {
        console.log('🧹 Limpiando ofertas expiradas...');
        
        await MarketService.cleanExpiredOffers();
        
      } catch (error) {
        console.error('❌ Error en offer cleanup job:', error);
      }
    });

    console.log('✅ Offer Cleanup Job iniciado - cada hora');
  }

  /**
   * Actualiza precios de jugadores basado en actividad del mercado
   */
  private startPriceUpdateJob(): void {
    cron.schedule('0 6 * * *', async () => { // Diariamente a las 6 AM
      try {
        console.log('💰 Actualizando precios de jugadores...');
        
        await this.updateAllPlayerPrices();
        
      } catch (error) {
        console.error('❌ Error en price update job:', error);
      }
    });

    console.log('✅ Price Update Job iniciado - diariamente a las 6 AM');
  }

  /**
   * Actualiza precios de todos los jugadores activos
   */
  private async updateAllPlayerPrices(): Promise<void> {
    const players = await Player.find({ isAvailable: true });
    
    for (const player of players) {
      // Calcular actividad de transferencias recientes
      const recentActivity = await Transfer.countDocuments({
        player: player._id,
        status: 'completed',
        completedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      });

      // Ajustar precio basado en actividad
      if (recentActivity > 0) {
        const priceAdjustment = Math.floor(player.marketValue * (recentActivity * 0.05));
        const newPrice = Math.max(1000, player.marketValue + priceAdjustment);
        
        if (newPrice !== player.marketValue) {
          player.marketValue = newPrice;
          await player.save();
        }
      }
    }
    
    console.log(`✅ Precios actualizados para ${players.length} jugadores`);
  }
}