import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trophy, Medal, Crown, TrendingUp, TrendingDown, Users, ArrowLeft, Eye } from 'lucide-react';
import { useLeagues } from '../../contexts/LeaguesContext';
import { useAuth } from '../../hooks/useAuth';

const LeagueStandings: React.FC = () => {
  const { leagueId } = useParams<{ leagueId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    currentLeague, 
    standings, 
    loading, 
    error, 
    selectLeague, 
    loadStandings,
    myLeagues 
  } = useLeagues();

  // ✅ FIXED: Get current league ID - either from URL params or first available league
  const getCurrentLeagueId = (): string | null => {
    if (leagueId) {
      return leagueId;
    }
    // If no leagueId in URL, use first available league
    if (myLeagues.length > 0) {
      return myLeagues[0].id;
    }
    return null;
  };

  const currentLeagueId = getCurrentLeagueId();

  useEffect(() => {
    const targetLeagueId = getCurrentLeagueId();
    
    if (targetLeagueId) {
      console.log('Loading standings for league:', targetLeagueId);
      selectLeague(targetLeagueId);
      loadStandings(targetLeagueId);
    } else {
      console.warn('No league available to load standings');
    }
  }, [leagueId, myLeagues]);

  const getRankIcon = (position: number) => {
    switch (position) {
      case 1:
        return <Crown className="w-5 h-5 text-yellow-400" />;
      case 2:
        return <Medal className="w-5 h-5 text-gray-400" />;
      case 3:
        return <Medal className="w-5 h-5 text-amber-600" />;
      default:
        return <span className="text-white font-bold">{position}</span>;
    }
  };

  const getChangeIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="w-4 h-4 text-green-400" />;
    if (change < 0) return <TrendingDown className="w-4 h-4 text-red-400" />;
    return <span className="w-4 h-4 text-gray-400">-</span>;
  };

  // ✅ FIXED: Use current league ID for navigation
  const handleViewTeam = (userId: string) => {
    const targetLeagueId = getCurrentLeagueId();
    if (targetLeagueId) {
      navigate(`/league/${targetLeagueId}/team/${userId}`);
    } else {
      console.error('No league ID available for team navigation');
    }
  };

  // ✅ FIXED: Better back navigation
  const handleBackClick = () => {
    if (leagueId) {
      // If we came from a specific league, go back to league list
      navigate('/my-leagues');
    } else {
      // If we came from general rankings, go to home/leagues
      navigate('/my-leagues');
    }
  };

  const getCurrentUserPosition = () => {
    if (!user?.id) return null;
    const userStanding = standings.find(s => s.user._id === user.id);
    return userStanding?.ranking || userStanding?.position;
  };

  const getCurrentUserPoints = () => {
    if (!user?.id) return null;
    const userStanding = standings.find(s => s.user._id === user.id);
    return userStanding?.totalPoints;
  };

  // ✅ ADDED: Handle case when no leagues are available
  if (myLeagues.length === 0 && !loading) {
    return (
      <div className="min-h-screen bg-dark-300">
        <div className="bg-dark-200 border-b border-gray-700">
          <div className="px-4 py-4">
            <div className="flex items-center space-x-4 mb-4">
              <button
                onClick={handleBackClick}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-bold text-white">Clasificación</h1>
            </div>
          </div>
        </div>
        <div className="p-4">
          <div className="text-center py-12">
            <Trophy className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">
              No tienes ligas aún
            </h3>
            <p className="text-gray-400 mb-6">
              Únete a una liga para ver las clasificaciones
            </p>
            <button
              onClick={() => navigate('/my-leagues')}
              className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-lg transition-colors"
            >
              Buscar Ligas
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-300 flex items-center justify-center">
        <div className="text-white">Cargando clasificación...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-dark-300 flex items-center justify-center">
        <div className="text-red-400">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-300">
      {/* Header */}
      <div className="bg-dark-200 border-b border-gray-700">
        <div className="px-4 py-4">
          <div className="flex items-center space-x-4 mb-4">
            <button
              onClick={handleBackClick}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold text-white">Clasificación</h1>
          </div>

          {currentLeague && (
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-white">{currentLeague.name}</h2>
              {currentLeague.description && (
                <p className="text-gray-400 text-sm">{currentLeague.description}</p>
              )}
            </div>
          )}

          {/* Stats del usuario */}
          {getCurrentUserPosition() && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-dark-100 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-primary-400">
                  {getCurrentUserPosition()}º
                </div>
                <div className="text-sm text-gray-400">Tu posición</div>
              </div>
              
              <div className="bg-dark-100 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-white">
                  {getCurrentUserPoints() || 0}
                </div>
                <div className="text-sm text-gray-400">Puntos totales</div>
              </div>
              
              <div className="bg-dark-100 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-green-400">+0</div>
                <div className="text-sm text-gray-400">Cambio semanal</div>
              </div>
              
              <div className="bg-dark-100 rounded-lg p-3 text-center">
                <div className="text-2xl font-bold text-white">
                  {standings.length}
                </div>
                <div className="text-sm text-gray-400">Participantes</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="p-4">
        {/* Tabla de clasificación */}
        <div className="bg-dark-200 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-gray-700">
            <div className="grid grid-cols-12 gap-4 text-xs font-medium text-gray-400 uppercase">
              <div className="col-span-1">Pos</div>
              <div className="col-span-6">Usuario</div>
              <div className="col-span-3">Puntos</div>
              <div className="col-span-2">Acciones</div>
            </div>
          </div>
          
          <div className="divide-y divide-gray-700">
            {standings.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-4 text-gray-500" />
                <p>No hay participantes en esta liga aún.</p>
              </div>
            ) : (
              standings.map((standing) => {
                const isCurrentUser = standing.user._id === user?._id;
                const position = standing.ranking || standing.position || 0;
                
                return (
                  <div
                    key={standing.user._id}
                    className={`p-4 hover:bg-dark-100 transition-colors ${
                      isCurrentUser ? 'bg-primary-600/10 border-l-4 border-primary-500' : ''
                    }`}
                  >
                    <div className="grid grid-cols-12 gap-4 items-center">
                      <div className="col-span-1 flex items-center justify-center">
                        {getRankIcon(position)}
                      </div>
                      
                      <div className="col-span-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                            <span className="text-white text-sm font-medium">
                              {standing.user.username?.charAt(0) || standing.user?.username?.charAt(0) || '?'}
                            </span>
                          </div>
                          <div>
                            <div className={`font-medium ${
                              isCurrentUser ? 'text-primary-400' : 'text-white'
                            }`}>
                              {standing.user.username || standing.user?.username || 'Usuario'}
                              {isCurrentUser && (
                                <span className="ml-2 text-xs text-primary-400">(Tú)</span>
                              )}
                            </div>
                            {standing.teamName && (
                              <div className="text-sm text-gray-400">{standing.teamName}</div>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="col-span-3">
                        <div className="text-center">
                          <span className="text-white font-bold text-lg">
                            {standing.totalPoints}
                          </span>
                          <span className="text-gray-400 text-sm ml-1">pts</span>
                          {standing.weeklyPoints !== undefined && (
                            <div className="text-xs text-gray-400">
                              Semanal: {standing.weeklyPoints}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="col-span-2 flex items-center justify-center">
                        <button
                          onClick={() => handleViewTeam(standing.user._id)}
                          className="bg-dark-100 hover:bg-dark-50 text-gray-300 hover:text-white px-3 py-1 rounded text-sm transition-colors flex items-center space-x-1"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Ver equipo</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Información adicional */}
        {currentLeague && (
          <div className="mt-6 bg-dark-200 rounded-lg p-4">
            <h3 className="text-lg font-semibold text-white mb-3">Información de la Liga</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Inicio:</span>
                <span className="text-white">
                  {new Date(currentLeague.startDate).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Fin:</span>
                <span className="text-white">
                  {new Date(currentLeague.endDate).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Tipo:</span>
                <span className="text-white">
                  {currentLeague.isPrivate ? 'Privada' : 'Pública'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Participantes:</span>
                <span className="text-white">
                  {standings.length}/{currentLeague.maxParticipants}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeagueStandings;