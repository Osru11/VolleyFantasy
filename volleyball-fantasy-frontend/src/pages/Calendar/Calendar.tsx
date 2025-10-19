import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { Match, Gameweek } from '../../types';

const Calendar: React.FC = () => {
  const [selectedGameweek, setSelectedGameweek] = useState(1);

  // Mock data para las jornadas
  const gameweeks: Gameweek[] = [
    {
      id: '1',
      number: 1,
      deadline: new Date('2025-08-15T19:00:00'),
      isActive: true,
      matches: [
        {
          id: '1',
          homeTeam: 'Girona FC',
          awayTeam: 'Rayo Vallecano',
          homeTeamLogo: '/logos/girona.png',
          awayTeamLogo: '/logos/rayo.png',
          date: new Date('2025-08-15T21:00:00'),
          score: { home: 1, away: 3 },
          status: 'finished'
        },
        {
          id: '2',
          homeTeam: 'Villarreal CF',
          awayTeam: 'Real Oviedo',
          homeTeamLogo: '/logos/villarreal.png',
          awayTeamLogo: '/logos/oviedo.png',
          date: new Date('2025-08-15T21:00:00'),
          score: { home: 2, away: 0 },
          status: 'finished'
        },
        {
          id: '3',
          homeTeam: 'RCD Mallorca',
          awayTeam: 'FC Barcelona',
          homeTeamLogo: '/logos/mallorca.png',
          awayTeamLogo: '/logos/barcelona.png',
          date: new Date('2025-08-16T21:00:00'),
          score: { home: 0, away: 3 },
          status: 'finished'
        },
        {
          id: '4',
          homeTeam: 'Valencia CF',
          awayTeam: 'Real Sociedad',
          homeTeamLogo: '/logos/valencia.png',
          awayTeamLogo: '/logos/sociedad.png',
          date: new Date('2025-08-16T21:00:00'),
          score: { home: 1, away: 1 },
          status: 'finished'
        },
        {
          id: '5',
          homeTeam: 'Deportivo Alavés',
          awayTeam: 'Levante UD',
          homeTeamLogo: '/logos/alaves.png',
          awayTeamLogo: '/logos/levante.png',
          date: new Date('2025-08-16T21:00:00'),
          score: { home: 2, away: 1 },
          status: 'finished'
        },
        {
          id: '6',
          homeTeam: 'Celta',
          awayTeam: 'Getafe CF',
          homeTeamLogo: '/logos/celta.png',
          awayTeamLogo: '/logos/getafe.png',
          date: new Date('2025-08-17T17:00:00'),
          status: 'scheduled'
        },
        {
          id: '7',
          homeTeam: 'Athletic Club',
          awayTeam: 'Sevilla FC',
          homeTeamLogo: '/logos/athletic.png',
          awayTeamLogo: '/logos/sevilla.png',
          date: new Date('2025-08-17T19:30:00'),
          status: 'scheduled'
        },
        {
          id: '8',
          homeTeam: 'RCD Espanyol',
          awayTeam: 'Atlético de Madrid',
          homeTeamLogo: '/logos/espanyol.png',
          awayTeamLogo: '/logos/atletico.png',
          date: new Date('2025-08-17T21:30:00'),
          status: 'scheduled'
        }
      ]
    }
  ];

  const currentGameweek = gameweeks.find(gw => gw.number === selectedGameweek);

  const getMatchStatusDisplay = (match: Match) => {
    switch (match.status) {
      case 'finished':
        return `${match.score?.home}-${match.score?.away}`;
      case 'live':
        return 'EN VIVO';
      case 'scheduled':
        return match.date.toLocaleTimeString('es-ES', { 
          hour: '2-digit', 
          minute: '2-digit' 
        });
      default:
        return '';
    }
  };

  const formatMatchDate = (date: Date) => {
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
                   'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    
    return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]}`;
  };

  const groupMatchesByDate = (matches: Match[]) => {
    const grouped: { [key: string]: Match[] } = {};
    
    matches.forEach(match => {
      const dateKey = match.date.toDateString();
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(match);
    });
    
    return grouped;
  };

  return (
    <div className="min-h-screen bg-dark-300">
      {/* Header */}
      <div className="bg-dark-200 border-b border-gray-700">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-white">Calendario</h1>
          </div>

          {/* Selector de jornadas */}
          <div className="flex items-center justify-center space-x-4">
            <button
              onClick={() => setSelectedGameweek(Math.max(1, selectedGameweek - 1))}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              disabled={selectedGameweek === 1}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            <div className="flex space-x-2">
              {Array.from({ length: 6 }, (_, i) => i + 1).map(gw => (
                <button
                  key={gw}
                  onClick={() => setSelectedGameweek(gw)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                    selectedGameweek === gw
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                  }`}
                >
                  J{gw}
                </button>
              ))}
            </div>
            
            <button
              onClick={() => setSelectedGameweek(Math.min(6, selectedGameweek + 1))}
              className="p-2 text-gray-400 hover:text-white transition-colors"
              disabled={selectedGameweek === 6}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="p-4">
        {currentGameweek && (
          <div className="space-y-6">
            {Object.entries(groupMatchesByDate(currentGameweek.matches)).map(([dateKey, matches]) => (
              <div key={dateKey} className="space-y-4">
                <h2 className="text-lg font-semibold text-white">
                  {formatMatchDate(new Date(dateKey))}
                </h2>
                
                <div className="bg-dark-200 rounded-lg overflow-hidden">
                  {matches.map((match, index) => (
                    <div
                      key={match.id}
                      className={`p-4 hover:bg-dark-100 transition-colors ${
                        index < matches.length - 1 ? 'border-b border-gray-700' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 flex items-center justify-between">
                          {/* Equipo local */}
                          <div className="flex items-center space-x-3 flex-1">
                            <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                              <span className="text-xs text-white font-medium">
                                {match.homeTeam.split(' ')[0].substring(0, 3).toUpperCase()}
                              </span>
                            </div>
                            <span className="text-white font-medium">
                              {match.homeTeam}
                            </span>
                          </div>
                          
                          {/* Resultado/Hora */}
                          <div className="px-4">
                            <div className={`text-center min-w-16 ${
                              match.status === 'live' 
                                ? 'bg-red-500 text-white px-2 py-1 rounded text-xs font-bold'
                                : match.status === 'finished'
                                ? 'text-white font-bold text-lg'
                                : 'text-gray-400 text-sm'
                            }`}>
                              {getMatchStatusDisplay(match)}
                            </div>
                            {match.status === 'scheduled' && (
                              <div className="text-xs text-gray-500 text-center mt-1">
                                Hoy
                              </div>
                            )}
                          </div>
                          
                          {/* Equipo visitante */}
                          <div className="flex items-center space-x-3 flex-1 justify-end">
                            <span className="text-white font-medium text-right">
                              {match.awayTeam}
                            </span>
                            <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                              <span className="text-xs text-white font-medium">
                                {match.awayTeam.split(' ')[0].substring(0, 3).toUpperCase()}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Calendar;