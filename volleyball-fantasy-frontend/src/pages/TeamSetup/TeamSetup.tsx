import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, Clock, Euro, Info, CheckCircle, XCircle, AlertCircle, ArrowLeft, Crown, Eye } from 'lucide-react';
import { Player, Position } from '../../types';
import PlayerCard from '../../components/Player/PlayerCard';
import VolleyballCourt from '../../components/Court/VolleyballCourt';
import { FantasyTeamService } from '../../services/fantasyTeamsService';
import { useLeagues } from '../../contexts/LeaguesContext';
import { useAuth } from '../../hooks/useAuth';

export interface FantasyTeam {
  _id: string;
  user: string;
  league: string;
  squad: {
    opposites: Player[];
    liberos: Player[];
    middles: Player[];
    receivers: Player[];
    setters: Player[];
    coaches: Player[];
  };
  formation: {
    lineup: Player[];
    bench: Player[];
    captain?: Player;
  };
  totalValue: number;
  currentBudget: number;
}

const TeamSetup: React.FC = () => {
  const { leagueId, userId } = useParams<{ leagueId?: string; userId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentLeague, myLeagues, selectLeague, standings, loadStandings } = useLeagues();
  
  const [fantasyTeam, setFantasyTeam] = useState<FantasyTeam | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'lineup' | 'squad' | 'points' | 'info'>('lineup');
  
  // Estados para edición (solo si es tu propio equipo)
  const [isFormationChanged, setIsFormationChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [localLineup, setLocalLineup] = useState<Player[]>([]);
  const [localBench, setLocalBench] = useState<Player[]>([]);
  const [localCaptain, setLocalCaptain] = useState<Player | null>(null);

  // Determinar si estamos viendo nuestro propio equipo o el de otro usuario
  const isViewingOwnTeam = !userId || userId === user?.id;
  const targetUserId = userId || user?.id;
  
  // Buscar información del usuario en las clasificaciones (para equipos de otros usuarios)
  const userInfo = userId ? standings.find(standing => standing.user._id === userId) : null;

  useEffect(() => {
  // ✅ FIXED: Get league ID - either from URL params or first available league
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
  console.log("Current League ID:", currentLeagueId);
  
  if (currentLeagueId) {
    // Cargar información de la liga
    if (!currentLeague || currentLeague.id !== currentLeagueId) {
      selectLeague(currentLeagueId);
    }
    
    // Cargar clasificaciones si estamos viendo el equipo de otro usuario
    if (userId && userId !== user?.id) {
      loadStandings(currentLeagueId);
    }
    
    // Cargar el equipo
    loadTeam(currentLeagueId);
  }
}, [leagueId, userId, myLeagues, user?.id]);

  useEffect(() => {
    if (fantasyTeam && isViewingOwnTeam) {
      setLocalLineup(fantasyTeam.formation.lineup || []);
      setLocalBench(fantasyTeam.formation.bench || []);
      setLocalCaptain(fantasyTeam.formation.captain || null);
      setIsFormationChanged(false);
    }
  }, [fantasyTeam, isViewingOwnTeam]);

  const loadTeam = async (currentLeagueId: string) => {
    if (!currentLeagueId || !targetUserId) return;
    
    setLoading(true);
    setError(null);

    try {
      console.log('Loading team - League:', currentLeagueId, 'User:', targetUserId, 'IsOwnTeam:', isViewingOwnTeam);
      
      let response;
      if (isViewingOwnTeam) {
        // Cargar mi propio equipo (requiere autenticación)
        response = await FantasyTeamService.getMyTeam(currentLeagueId);
      } else {
        // Cargar equipo de otro usuario (sin autenticación)
        response = await FantasyTeamService.getUserTeam(targetUserId, currentLeagueId);
      }
      
      console.log('Team loaded:', response);
      setFantasyTeam(response.data.fantasyTeam);
    } catch (err: any) {
      console.error('Error loading team:', err);
      setError(err.message || 'Error al cargar el equipo');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveFormation = async () => {
    if (!fantasyTeam || !isFormationChanged || !isViewingOwnTeam) return;

    setIsSaving(true);
    setSaveSuccess(false);
    setError(null);

    try {
      const formationData = {
        lineup: localLineup.map(p => p.id),
        bench: localBench.map(p => p.id),
        captain: localCaptain?.id
      };

      const currentLeagueId = leagueId || (myLeagues.length > 0 ? myLeagues[0].id : '');
      await FantasyTeamService.updateFormation(currentLeagueId, formationData);
      
      setIsFormationChanged(false);
      setSaveSuccess(true);
      
      // Recargar el equipo
      await loadTeam(currentLeagueId);
      
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error saving formation:', err);
      setError(err.message || 'Error al actualizar la formación');
    } finally {
      setIsSaving(false);
    }
  };

  const getPositionName = (position: Position): string => {
    const positions = {
      'C': 'Central',
      'CO': 'Colocador', 
      'OP': 'Opuesto',
      'R': 'Receptor',
      'L': 'Líbero',
      'ENT': 'Entrenador'
    };
    return positions[position];
  };

  const getPositionColor = (position: Position): string => {
    const colors = {
      'C': 'bg-blue-500',
      'CO': 'bg-green-500',
      'OP': 'bg-red-500', 
      'R': 'bg-yellow-500',
      'L': 'bg-purple-500',
      'ENT': 'bg-gray-500'
    };
    return colors[position];
  };

  const getAllPlayers = (): Player[] => {
    if (!fantasyTeam) return [];
    
    const { squad } = fantasyTeam;
    return [
      ...squad.opposites,
      ...squad.liberos,
      ...squad.middles,
      ...squad.receivers,
      ...squad.setters,
      ...squad.coaches
    ];
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('es-ES').format(price);
  };

  const getBackUrl = () => {
    if (userId) {
    // If we're viewing another user's team, go back to rankings
      const currentLeagueId = leagueId || (myLeagues.length > 0 ? myLeagues[0].id : '');
      if (currentLeagueId) {
        return `/league/${currentLeagueId}/rankings`;
      }
    return '/rankings'; // fallback
    }
      // Si estamos viendo nuestro propio equipo
      return '/my-leagues';
  };

  const getPageTitle = () => {
    if (isViewingOwnTeam) {
      return 'Mi Equipo';
    }
    return `Equipo de ${userInfo?.user.username || 'Usuario'}`;
  };

  if (loading && !fantasyTeam) {
    return (
      <div className="min-h-screen bg-dark-300 flex items-center justify-center">
        <div className="text-white">Cargando equipo...</div>
      </div>
    );
  }

  if (error && !fantasyTeam) {
    return (
      <div className="min-h-screen bg-dark-300">
        <div className="bg-dark-200 border-b border-gray-700 px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(getBackUrl())}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold text-white">Error</h1>
          </div>
        </div>
        <div className="p-4">
          <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-center">
            <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-2" />
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={() => loadTeam(leagueId || (myLeagues.length > 0 ? myLeagues[0].id : ''))}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!fantasyTeam) {
    return (
      <div className="min-h-screen bg-dark-300">
        <div className="bg-dark-200 border-b border-gray-700 px-4 py-4">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate(getBackUrl())}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold text-white">Equipo no encontrado</h1>
          </div>
        </div>
        <div className="p-4">
          <div className="bg-gray-700 rounded-lg p-8 text-center">
            <Users className="w-12 h-12 text-gray-500 mx-auto mb-4" />
            <p className="text-gray-400 mb-4">
              {isViewingOwnTeam 
                ? "No tienes un equipo en ninguna liga activa."
                : "No se pudo encontrar el equipo del usuario en esta liga."
              }
            </p>
            {isViewingOwnTeam && (
              <button
                onClick={() => navigate('/leagues')}
                className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                Unirse a una Liga
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Tabs según el contexto
  const tabs = [
    { id: 'lineup', name: 'Alineación', icon: Users },
    { id: 'squad', name: 'Plantilla', icon: Users },
    { id: 'points', name: 'Puntos', icon: Users },
    ...(!isViewingOwnTeam ? [{ id: 'info', name: 'Información', icon: Info }] : [])
  ];

  return (
    <div className="min-h-screen bg-dark-300">
      {/* Header */}
      <div className="bg-dark-200 border-b border-gray-700">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate(getBackUrl())}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-bold text-white">{getPageTitle()}</h1>
                  {!isViewingOwnTeam && userInfo && (
                    <div className="flex items-center space-x-1">
                      {(userInfo.position || userInfo.ranking) <= 3 && (
                        <Crown className="w-5 h-5 text-yellow-400" />
                      )}
                      <span className="bg-primary-600 text-white px-2 py-1 rounded text-sm font-medium">
                        #{userInfo.position || userInfo.ranking}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="flex items-center space-x-4 mt-2 text-sm text-gray-400">
                  <div className="flex items-center space-x-1">
                    <span>JUGADORES {getAllPlayers().length}/26</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Euro className="w-4 h-4" />
                    <span>€{formatPrice(fantasyTeam.totalValue)}</span>
                  </div>
                  {isViewingOwnTeam && (
                    <div className="flex items-center space-x-1 text-green-400">
                      <Euro className="w-4 h-4" />
                      <span>€{formatPrice(fantasyTeam.currentBudget)} disponible</span>
                    </div>
                  )}
                  {!isViewingOwnTeam && userInfo && (
                    <div className="flex items-center space-x-1">
                      <span>{userInfo.totalPoints} puntos</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Liga info */}
          {currentLeague && (
            <div className="mb-4">
              <h2 className="text-lg font-semibold text-white">{currentLeague.name}</h2>
              {currentLeague.description && (
                <p className="text-gray-400 text-sm">{currentLeague.description}</p>
              )}
            </div>
          )}

          {/* Tabs */}
          <div className="flex space-x-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-dark-300 text-white border-b-2 border-primary-500'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4">
        {activeTab === 'lineup' && (
          <div className="space-y-6">
            {/* Formación */}
            <div className="bg-dark-200 rounded-lg p-4">
              <div className="flex items-center mb-4">
                <Users className="w-5 h-5 text-gray-400 mr-2" />
                <h3 className="text-lg font-semibold text-white">Alineación Titular</h3>
                {(isViewingOwnTeam ? localCaptain : fantasyTeam.formation.captain) && (
                  <div className="ml-4 flex items-center text-sm text-yellow-400">
                    <Crown className="w-4 h-4 mr-1" />
                    <span>Capitán: {(isViewingOwnTeam ? localCaptain : fantasyTeam.formation.captain)?.name}</span>
                  </div>
                )}
              </div>
              
              <VolleyballCourt 
                players={isViewingOwnTeam ? localLineup : fantasyTeam.formation.lineup}
                onPlayerClick={(player) => {
                  console.log('Jugador seleccionado:', player);
                }}
              />
            </div>

            {/* Banquillo */}
            <div className="bg-dark-200 rounded-lg p-4">
              <div className="flex items-center mb-4">
                <Users className="w-5 h-5 text-gray-400 mr-2" />
                <h3 className="text-lg font-semibold text-white">Banquillo</h3>
                <span className="ml-2 text-sm text-gray-400">
                  ({(isViewingOwnTeam ? localBench : fantasyTeam.formation.bench).length}/4)
                </span>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {(isViewingOwnTeam ? localBench : fantasyTeam.formation.bench).map((player) => (
                  <div key={player.id} className="bg-dark-100 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className={`px-2 py-1 text-xs font-bold rounded text-white ${getPositionColor(player.position)}`}>
                        {player.position}
                      </span>
                    </div>
                    <div className="text-white font-medium text-sm truncate">{player.name}</div>
                    <div className="text-gray-400 text-xs">{getPositionName(player.position)}</div>
                    <div className="text-green-400 text-xs font-bold">{player.points} pts</div>
                  </div>
                ))}
                
                {Array.from({ 
                  length: 4 - (isViewingOwnTeam ? localBench : fantasyTeam.formation.bench).length 
                }).map((_, index) => (
                  <div
                    key={`empty-${index}`}
                    className="bg-dark-100 border-2 border-dashed border-gray-600 rounded-lg p-4 min-h-24 flex items-center justify-center"
                  >
                    <div className="text-center">
                      <Users className="w-6 h-6 text-gray-500 mx-auto mb-1" />
                      <span className="text-xs text-gray-500">Vacante</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Entrenador */}
            {fantasyTeam.squad.coaches.length > 0 && (
              <div className="bg-dark-200 rounded-lg p-4">
                <div className="flex items-center mb-4">
                  <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center mr-3">
                    <Users className="w-4 h-4 text-gray-300" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Entrenador</h3>
                </div>
                
                {fantasyTeam.squad.coaches.map((coach) => (
                  <div key={coach.id} className="bg-dark-100 rounded-lg p-4 max-w-sm">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gray-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">
                          {coach.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <span className={`px-2 py-1 text-xs font-bold rounded text-white ${getPositionColor(coach.position)}`}>
                            {coach.position}
                          </span>
                          <span className="text-white font-medium">{coach.name}</span>
                        </div>
                        <div className="text-gray-400 text-sm">{getPositionName(coach.position)}</div>
                        <div className="text-green-400 text-sm font-bold">{coach.points} pts</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Guardar formación - Solo para tu propio equipo */}
            {isViewingOwnTeam && (
              <div className="bg-dark-200 rounded-lg p-4 border-l-4 border-primary-500">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Info className="w-5 h-5 text-primary-500 mr-2" />
                    <span className="text-white font-medium">
                      {isFormationChanged ? 'HAY CAMBIOS SIN GUARDAR' : 'FORMACIÓN GUARDADA'}
                    </span>
                  </div>
                  <button
                    onClick={handleSaveFormation}
                    disabled={!isFormationChanged || isSaving}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                      isFormationChanged && !isSaving
                        ? 'bg-primary-600 hover:bg-primary-700 text-white'
                        : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {isSaving ? 'Guardando...' : 'Guardar Cambios'}
                  </button>
                </div>
                
                {saveSuccess && (
                  <div className="mt-2 flex items-center text-green-400 text-sm">
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Formación guardada correctamente
                  </div>
                )}
                
                {error && (
                  <div className="mt-2 flex items-center text-red-400 text-sm">
                    <XCircle className="w-4 h-4 mr-1" />
                    {error}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'squad' && (
          <div className="space-y-6">
            <div className="bg-dark-200 rounded-lg">
              <div className="p-4 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-white">Plantilla Completa</h3>
                <p className="text-sm text-gray-400 mt-1">
                  {isViewingOwnTeam ? 'Gestiona todos los jugadores de tu equipo' : 'Todos los jugadores del equipo'} ({getAllPlayers().length}/26)
                </p>
              </div>
              
              <div className="divide-y divide-gray-700">
                {getAllPlayers().map((player) => (
                  <PlayerCard
                    key={player.id}
                    player={player}
                    variant="basic"
                    showStats={true}
                    className="border-0 rounded-none hover:bg-dark-100"
                    onAction={isViewingOwnTeam ? (player, action) => {
                      console.log('Player action:', action, player.name);
                    } : undefined}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'points' && (
          <div className="space-y-6">
            {/* Resumen de puntos */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-dark-200 rounded-lg p-4">
                <div className="text-2xl font-bold text-white">
                  {getAllPlayers().reduce((sum, player) => sum + player.points, 0)}
                </div>
                <div className="text-sm text-gray-400">TOTAL PUNTOS</div>
              </div>
              
              <div className="bg-dark-200 rounded-lg p-4">
                <div className="text-2xl font-bold text-green-400">
                  {Math.max(...getAllPlayers().map(p => p.points), 0)}
                </div>
                <div className="text-sm text-gray-400">MEJOR JUGADOR</div>
              </div>
              
              <div className="bg-dark-200 rounded-lg p-4">
                <div className="text-2xl font-bold text-blue-400">
                  {getAllPlayers().length > 0 
                    ? (getAllPlayers().reduce((sum, player) => sum + player.points, 0) / getAllPlayers().length).toFixed(2)
                    : '0.00'
                  }
                </div>
                <div className="text-sm text-gray-400">MEDIA EQUIPO</div>
              </div>
            </div>

            {/* Detalles por jugador */}
            <div className="bg-dark-200 rounded-lg">
              <div className="p-4 border-b border-gray-700">
                <h3 className="text-lg font-semibold text-white">Puntos por Jugador</h3>
              </div>
              
              <div className="divide-y divide-gray-700">
                {(isViewingOwnTeam ? localLineup : fantasyTeam.formation.lineup).map((player) => (
                  <div key={player.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center">
                          <span className="text-white text-sm font-medium">
                            {player.name.charAt(0)}
                          </span>
                        </div>
                        
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className={`px-2 py-1 text-xs font-medium rounded ${getPositionColor(player.position)} text-white`}>
                              {player.position}
                            </span>
                            <span className="text-white font-medium">{player.name}</span>
                            {player.id === (isViewingOwnTeam ? localCaptain : fantasyTeam.formation.captain)?.id && (
                              <span className="text-yellow-400 text-xs font-bold">(C)</span>
                            )}
                          </div>
                          <div className="text-sm text-gray-400">{player.team}</div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-400">{player.points}</div>
                        <div className="text-xs text-gray-400">PTS</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab de información - Solo para equipos de otros usuarios */}
        {activeTab === 'info' && !isViewingOwnTeam && userInfo && (
          <div className="space-y-6">
            {/* Información del usuario */}
            <div className="bg-dark-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-white mb-3">Estadísticas del Usuario</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary-400">
                    #{userInfo.position || userInfo.ranking}
                  </div>
                  <div className="text-sm text-gray-400">Posición</div>
                </div>
                
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">
                    {userInfo.totalPoints}
                  </div>
                  <div className="text-sm text-gray-400">Puntos totales</div>
                </div>
                
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400">
                    {userInfo.weeklyPoints || 0}
                  </div>
                  <div className="text-sm text-gray-400">Última jornada</div>
                </div>
                
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-400">
                    €{formatPrice(fantasyTeam.totalValue)}
                  </div>
                  <div className="text-sm text-gray-400">Valor equipo</div>
                </div>
              </div>
            </div>

            {/* Información del equipo */}
            <div className="bg-dark-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-white mb-3">Detalles del Equipo</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Jugadores de campo:</span>
                  <span className="text-white">{getAllPlayers().filter(p => p.position !== 'ENT').length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Entrenadores:</span>
                  <span className="text-white">{fantasyTeam.squad.coaches.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Alineación:</span>
                  <span className="text-white">{fantasyTeam.formation.lineup.length}/7</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Banquillo:</span>
                  <span className="text-white">{fantasyTeam.formation.bench.length}/4</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Valor total:</span>
                  <span className="text-yellow-400 font-bold">€{formatPrice(fantasyTeam.totalValue)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Presupuesto actual:</span>
                  <span className="text-green-400 font-bold">€{formatPrice(fantasyTeam.currentBudget)}</span>
                </div>
              </div>
            </div>

            {/* Distribución por posiciones */}
            <div className="bg-dark-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-white mb-3">Distribución por Posiciones</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {Object.entries({
                  'OP': fantasyTeam.squad.opposites.length,
                  'L': fantasyTeam.squad.liberos.length,
                  'C': fantasyTeam.squad.middles.length,
                  'R': fantasyTeam.squad.receivers.length,
                  'CO': fantasyTeam.squad.setters.length,
                  'ENT': fantasyTeam.squad.coaches.length
                }).map(([position, count]) => (
                  <div key={position} className="flex items-center justify-between bg-dark-100 rounded p-3">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 text-xs font-bold rounded text-white ${getPositionColor(position as Position)}`}>
                        {position}
                      </span>
                      <span className="text-gray-400">{getPositionName(position as Position)}</span>
                    </div>
                    <span className="text-white font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamSetup;