// src/services/scoringService.ts
import PlayerPerformance from '@/models/PlayerPerformance';
import FantasyTeam from '@/models/FantasyTeam';
import Player from '@/models/Player';
import { config } from '@/config';

export class ScoringService {
  /**
   * Calcula los puntos fantasy de un jugador basado en sus estadísticas
   */
  static calculateFantasyPoints(stats: any, position: string): { 
    total: number, 
    breakdown: any 
  } {
    const scoring = config.scoring;
    let points = 0;
    const breakdown = {
      killPoints: 0,
      blockPoints: 0,
      acePoints: 0,
      digPoints: 0,
      assistPoints: 0,
      errorPenalty: 0,
      bonusPoints: 0
    };

    // Puntos base por estadística
    breakdown.killPoints = stats.kills * scoring.kill;
    breakdown.blockPoints = stats.blocks * scoring.block;
    breakdown.acePoints = stats.aces * scoring.ace;
    breakdown.digPoints = stats.digs * scoring.dig;
    breakdown.assistPoints = stats.assists * scoring.assist;
    breakdown.errorPenalty = stats.errors * scoring.error;

    // Bonificaciones por posición
    switch (position) {
      case 'LIB':
        // Liberos: bonificación por defensas excepcionales
        if (stats.digs >= 20) breakdown.bonusPoints += 5;
        if (stats.reception >= 80) breakdown.bonusPoints += 3; // % recepción
        break;
      case 'ATT':
      case 'OPP':
        // Atacantes: bonificación por remates excepcionales
        if (stats.kills >= 15) breakdown.bonusPoints += 5;
        if (stats.kills >= 20) breakdown.bonusPoints += 3;
        break;
      case 'CEN':
        // Centrales: bonificación por bloqueos
        if (stats.blocks >= 8) breakdown.bonusPoints += 5;
        if (stats.blocks >= 12) breakdown.bonusPoints += 3;
        break;
      case 'SET':
        // Colocadores: bonificación por asistencias
        if (stats.assists >= 30) breakdown.bonusPoints += 5;
        if (stats.setting >= 70) breakdown.bonusPoints += 3; // % efectividad
        break;
    }

    // Penalizaciones por partido perdido o mal rendimiento
    if (stats.errors > 10) breakdown.bonusPoints -= 2;

    points = Object.values(breakdown).reduce((sum, value) => sum + value, 0);
    
    return {
      total: Math.max(0, Math.round(points)), // Mínimo 0 puntos
      breakdown
    };
  }

  /**
   * Procesa el rendimiento de un jugador en un partido
   */
  static async processPlayerPerformance(
    playerId: string,
    matchId: string,
    matchday: number,
    stats: any
  ): Promise<void> {
    try {
      const player = await Player.findById(playerId);
      if (!player) return;

      const fantasyPoints = this.calculateFantasyPoints(stats, player.position);

      // Crear registro de rendimiento
      const performance = new PlayerPerformance({
        player: playerId,
        match: matchId,
        matchday,
        stats,
        fantasyPoints: fantasyPoints.total,
        breakdown: fantasyPoints.breakdown
      });

      await performance.save();

      // Actualizar estadísticas de temporada del jugador
      await this.updatePlayerSeasonStats(player, stats, fantasyPoints.total);

      console.log(`✅ Procesado rendimiento de ${player.name}: ${fantasyPoints.total} puntos`);

    } catch (error) {
      console.error(`Error processing player performance:`, error);
    }
  }

  /**
   * Actualiza las estadísticas de temporada del jugador
   */
  private static async updatePlayerSeasonStats(player: any, matchStats: any, fantasyPoints: number) {
    const stats = player.seasonStats;
    
    stats.matchesPlayed += 1;
    stats.totalPoints += fantasyPoints;
    stats.averagePoints = stats.totalPoints / stats.matchesPlayed;
    stats.kills += matchStats.kills || 0;
    stats.blocks += matchStats.blocks || 0;
    stats.aces += matchStats.aces || 0;
    stats.digs += matchStats.digs || 0;
    stats.assists += matchStats.assists || 0;
    stats.errors += matchStats.errors || 0;

    await player.save();
  }

  /**
   * Calcula puntos para todos los equipos fantasy en una jornada
   */
  static async calculateMatchdayPoints(matchday: number): Promise<void> {
    try {
      console.log(`🏐 Calculando puntos de la jornada ${matchday}...`);

      const fantasyTeams = await FantasyTeam.find({})
        .populate('formation.lineup formation.captain');

      for (const team of fantasyTeams) {
        let weeklyPoints = 0;

        // Calcular puntos de jugadores titulares
        for (const playerId of team.formation.lineup) {
          const performance = await PlayerPerformance.findOne({
            player: playerId,
            matchday
          });

          if (performance) {
            let playerPoints = performance.fantasyPoints;
            
            // Aplicar multiplicador de capitán
            if (team.formation.captain && 
                team.formation.captain.toString() === playerId.toString()) {
              playerPoints *= config.scoring.captainMultiplier;
            }

            weeklyPoints += playerPoints;
          }
        }

        // Actualizar puntos del equipo
        team.weeklyPoints = weeklyPoints;
        team.totalPoints += weeklyPoints;
        await team.save();

        console.log(`Equipo ${team.teamName}: ${weeklyPoints} puntos esta jornada`);
      }

      // Actualizar rankings
      await this.updateLeagueRankings();

    } catch (error) {
      console.error('Error calculating matchday points:', error);
    }
  }

  /**
   * Actualiza los rankings de todas las ligas
   */
  private static async updateLeagueRankings(): Promise<void> {
    try {
      const leagues = await FantasyTeam.distinct('league');

      for (const leagueId of leagues) {
        const teams = await FantasyTeam.find({ league: leagueId })
          .sort({ totalPoints: -1 });

        for (let i = 0; i < teams.length; i++) {
          teams[i].ranking = i + 1;
          await teams[i].save();
        }
      }

    } catch (error) {
      console.error('Error updating league rankings:', error);
    }
  }
}

