// src/services/dataService.ts
export class DataService {
  /**
   * Simula la obtención de datos de partidos desde una API externa
   * En producción, esto se conectaría a una API real de voleibol
   */
  static async fetchMatchData(matchId: string) {
    // Simulación de datos de partido
    return {
      matchId,
      status: 'finished',
              result: {
        homeScore: 3,
        awayScore: 1,
        sets: [
          { homePoints: 25, awayPoints: 20 },
          { homePoints: 23, awayPoints: 25 },
          { homePoints: 25, awayPoints: 18 },
          { homePoints: 25, awayPoints: 22 }
        ]
      },
      playerStats: [
        {
          playerId: '507f1f77bcf86cd799439011',
          stats: {
            played: true,
            minutesPlayed: 95,
            kills: 18,
            blocks: 4,
            aces: 2,
            digs: 12,
            assists: 1,
            errors: 3,
            reception: 85,
            setting: 0
          }
        }
        // Más jugadores...
      ]
    };
  }

  /**
   * Obtiene equipos y jugadores desde fuente externa
   */
  static async fetchTeamsAndPlayers() {
    // En producción, esto vendría de una API real
    return {
      teams: [
        {
          name: "Club Voleibol Madrid",
          shortName: "CVM",
          city: "Madrid",
          founded: 1995
        }
      ],
      players: [
        {
          name: "Carlos Fernández",
          position: "ATT",
          age: 28,
          height: 195,
          nationality: "España"
        }
      ]
    };
  }
}