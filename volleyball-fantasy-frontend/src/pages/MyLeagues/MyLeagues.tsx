import React, { useState, useEffect } from 'react';
import { Trophy, Users, Clock, Plus, Search, Crown, AlertCircle, Star, Loader2, Copy, Check, Eye } from 'lucide-react';
import { League } from '../../types';
import { useLeagues } from '../../contexts/LeaguesContext';
import { validateLeagueName, validateInviteCode } from '../../utils/validation';
import { useNavigate } from 'react-router-dom';
import { config } from '../../env';

interface LeagueWithStandings extends League {
  inviteCode?: string;
  userPosition?: number | null;
  userPoints?: number | null;
}

const MyLeagues: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'my-leagues' | 'join' | 'create'>('my-leagues');
  const [searchCode, setSearchCode] = useState('');
  const [newLeagueName, setNewLeagueName] = useState('');
  const [newLeagueDescription, setNewLeagueDescription] = useState('');
  const [isPrivateLeague, setIsPrivateLeague] = useState(false);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [leaguesWithStandings, setLeaguesWithStandings] = useState<LeagueWithStandings[]>([]);
  const [standingsLoading, setStandingsLoading] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState<string | null>(null);

  const {
    myLeagues,
    publicLeagues,
    loading,
    error,
    createLeague,
    joinLeague,
    loadMyLeagues,
    loadStandings,
    getUserPositionInLeague,
    getUserPointsInLeague,
    reloadAfterLogin,
    clearError
  } = useLeagues();

  const isAuthenticated = () => {
    const token = localStorage.getItem(config.STORAGE_KEYS.TOKEN);
    const user = localStorage.getItem(config.STORAGE_KEYS.USER);
    return !!(token && user);
  };

  const getCurrentUserId = (): string => {
    const userStr = localStorage.getItem(config.STORAGE_KEYS.USER);
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        return user.id || user._id || '';
      } catch (error) {
        console.error('Error parsing user from localStorage:', error);
      }
    }
    return '';
  };

  useEffect(() => {
    console.log('MyLeagues mounted. Authenticated:', isAuthenticated(), 'myLeagues:', myLeagues.length);
    
    if (isAuthenticated() && myLeagues.length === 0 && !loading) {
      console.log('Loading leagues on mount...');
      reloadAfterLogin();
    }
  }, []);

  useEffect(() => {
    console.log('myLeagues changed:', myLeagues.length, 'leagues found');
    
    if (myLeagues.length > 0) {
      const initialLeaguesData: LeagueWithStandings[] = myLeagues.map(league => ({
        ...league,
        userPosition: null,
        userPoints: null,
      }));
      
      
      setLeaguesWithStandings(initialLeaguesData);
      console.log('Leagues displayed, now loading standings...');
        loadLeagueStandings();
    } else {
      setLeaguesWithStandings([]);
    }
  }, [myLeagues]);

  const loadLeagueStandings = async () => {
    if (!isAuthenticated() || myLeagues.length === 0 || standingsLoading) {
      return;
    }

    setStandingsLoading(true);
    console.log('Starting to load standings for', myLeagues.length, 'leagues...');
    
    const currentUserId = getCurrentUserId();
    
    if (!currentUserId) {
      console.warn('No user ID found, cannot load standings');
      setStandingsLoading(false);
      return;
    }
    
    const leaguesWithStandingsData: LeagueWithStandings[] = [];
    
    for (const league of myLeagues) {
      try {
        if (myLeagues.indexOf(league) > 0) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }

        await loadStandings(league.id);
        
        const userPosition = getUserPositionInLeague(league.id, currentUserId);
        const userPoints = getUserPointsInLeague(league.id, currentUserId);
        
        const leagueWithStanding: LeagueWithStandings = {
          ...league,
          userPosition: userPosition ?? null,
          userPoints: userPoints ?? null,
        };
        leaguesWithStandingsData.push(leagueWithStanding);
      } catch (error) {
        console.error(`Error loading standings for league ${league.id}:`, error);
        leaguesWithStandingsData.push({
          ...league,
          userPosition: null,
          userPoints: null,
        });
      }
    }
    
    console.log('All standings loaded, updating display...');
    setLeaguesWithStandings(leaguesWithStandingsData);
    setStandingsLoading(false);
  };

  const handleCreateLeague = async () => {
    if (isSubmitting) return;

    const nameValidation = validateLeagueName(newLeagueName);
    if (!nameValidation.isValid) {
      setFormErrors({ name: nameValidation.errors[0] });
      return;
    }

    setIsSubmitting(true);
    setFormErrors({});

    try {
      await createLeague({
        name: newLeagueName,
        description: newLeagueDescription,
        isPrivate: isPrivateLeague
      });

      setNewLeagueName('');
      setNewLeagueDescription('');
      setIsPrivateLeague(false);
      setActiveTab('my-leagues');
    } catch (err: any) {
      setFormErrors({ submit: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinWithCode = async () => {
    if (isSubmitting) return;

    if (!validateInviteCode(searchCode)) {
      setFormErrors({ code: 'Código de invitación inválido' });
      return;
    }

    setIsSubmitting(true);
    setFormErrors({});

    try {
      await joinLeague({ inviteCode: searchCode.toUpperCase() });
      setSearchCode('');
      setActiveTab('my-leagues');
    } catch (err: any) {
      setFormErrors({ code: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinPublicLeague = async (leagueId: string) => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await joinLeague({ inviteCode: leagueId });
    } catch (err: any) {
      setFormErrors({ public: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyInviteCode = async (code: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
        return;
      }
      
      const textArea = document.createElement('textarea');
      textArea.value = code;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      const successful = document.execCommand('copy');
      if (successful) {
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
      } else {
        console.error('Fallback copy failed');
        alert('No se pudo copiar el código. Cópialo manualmente: ' + code);
      }
      
      document.body.removeChild(textArea);
    } catch (err) {
      console.error('Error copying to clipboard:', err);
      alert('No se pudo copiar automáticamente. Código: ' + code);
    }
  };

  const handleLeagueClick = (leagueId: string) => {
    navigate(`/rankings`);
  };

  const handleRefreshLeagues = async () => {
    clearError();
    await loadMyLeagues();
  };

  const handleInviteClick = (league: LeagueWithStandings) => {
    setShowInviteModal(league.inviteCode || '');
  };

  const LeagueCard: React.FC<{ 
    league: LeagueWithStandings; 
    showJoinButton?: boolean; 
    isUserLeague?: boolean 
  }> = ({ league, showJoinButton = false, isUserLeague = false }) => (
    <div className="bg-dark-200 rounded-lg p-4 hover:bg-dark-100 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <h3 className="text-white font-semibold text-lg">{league.name}</h3>
            {league.isPrivate && (
              <div className="flex items-center space-x-1 text-yellow-400">
                <Crown className="w-4 h-4" />
                <span className="text-xs">Privada</span>
              </div>
            )}
            {isUserLeague && (
              <Star className="w-4 h-4 text-yellow-400 fill-current" />
            )}
          </div>
          
          {league.description && (
            <p className="text-gray-400 text-sm mb-2">{league.description}</p>
          )}
          
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-gray-400" />
              <span className="text-white">
                {league.participants.length || 0}/{league.maxParticipants}
              </span>
              <span className="text-gray-400">participantes</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <span className="text-white">
                {new Date(league.startDate).toLocaleDateString()}
              </span>
            </div>
          </div>

          {league.inviteCode && isUserLeague && (
            <div className="mt-2 flex items-center space-x-2">
              <span className="text-xs text-gray-400">Código:</span>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono bg-dark-100 px-2 py-1 rounded text-yellow-400">
                  {league.inviteCode}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopyInviteCode(league.inviteCode!);
                  }}
                  className="p-1 hover:bg-dark-100 rounded transition-colors"
                  title="Copiar código"
                >
                  {copiedCode === league.inviteCode ? (
                    <Check className="w-3 h-3 text-green-400" />
                  ) : (
                    <Copy className="w-3 h-3 text-gray-400 hover:text-white" />
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
        
        {showJoinButton && (
          <button 
            onClick={() => handleJoinPublicLeague(league.id)}
            disabled={isSubmitting}
            className="bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm transition-colors ml-4 flex items-center space-x-2"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span>Unirse</span>
            )}
          </button>
        )}
      </div>
      
      {isUserLeague && (
        <div className="border-t border-gray-700 pt-3 mt-3">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-400">
              Tu posición: <span className="text-white font-semibold">
                {standingsLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin inline" />
                ) : (
                  `#${league.userPosition ?? '-'}`
                )}
              </span>
              {league.userPoints !== null && league.userPoints !== undefined && (
                <span className="ml-2">
                  Puntos: <span className="text-primary-400 font-semibold">{league.userPoints}</span>
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => handleLeagueClick(league.id)}
                className="text-primary-400 hover:text-primary-300 text-sm transition-colors flex items-center space-x-1"
              >
                <Eye className="w-4 h-4" />
                <span>Ver clasificación →</span>
              </button>
              
              {(league.currentParticipants || 0) < league.maxParticipants && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    handleInviteClick(league);
                  }}
                  className="bg-yellow-600 hover:bg-yellow-700 text-white px-3 py-1 rounded text-sm transition-colors flex items-center space-x-1"
                >
                  <Users className="w-3 h-3" />
                  <span>Invitar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-dark-300">
      {/* Header */}
      <div className="bg-dark-200 border-b border-gray-700">
        <div className="px-4 py-4">
          <h1 className="text-xl font-bold text-white mb-4">Mis Ligas</h1>

          {/* Tabs */}
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab('my-leagues')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'my-leagues'
                  ? 'bg-dark-300 text-white border-b-2 border-primary-500'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-1">
                <Trophy className="w-4 h-4" />
                <span>Mis Ligas</span>
              </div>
            </button>
            
            <button
              onClick={() => setActiveTab('join')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'join'
                  ? 'bg-dark-300 text-white border-b-2 border-primary-500'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-1">
                <Search className="w-4 h-4" />
                <span>Unirse</span>
              </div>
            </button>
            
            <button
              onClick={() => setActiveTab('create')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'create'
                  ? 'bg-dark-300 text-white border-b-2 border-primary-500'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <div className="flex items-center space-x-1">
                <Plus className="w-4 h-4" />
                <span>Crear</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="p-4">
        {/* Error global */}
        {error && activeTab !== 'join' &&(
          <div className="mb-4 bg-red-600/10 border border-red-600/20 rounded-lg p-3 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <div className="flex flex-col">
                <span className="text-red-400 text-sm">{error}</span>
                {error.includes('Demasiadas peticiones') && (
                  <span className="text-red-300 text-xs mt-1">
                    Intenta refrescar en unos segundos
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {error.includes('Demasiadas peticiones') && (
                <button 
                  onClick={handleRefreshLeagues}
                  disabled={loading}
                  className="text-red-300 hover:text-red-200 text-xs px-2 py-1 bg-red-600/20 rounded"
                >
                  {loading ? 'Refrescando...' : 'Reintentar'}
                </button>
              )}
              <button 
                onClick={clearError}
                className="text-red-400 hover:text-red-300"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {activeTab === 'my-leagues' && (
          <div className="space-y-6">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
              </div>
            ) : leaguesWithStandings.length === 0 ? (
              <div className="text-center py-12">
                <Trophy className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-white mb-2">
                  No tienes ligas aún
                </h3>
                <p className="text-gray-400 mb-6">
                  Únete a una liga existente o crea tu propia liga
                </p>
                <div className="space-x-4">
                  <button
                    onClick={() => setActiveTab('join')}
                    className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-lg transition-colors"
                  >
                    Buscar Ligas
                  </button>
                  <button
                    onClick={() => setActiveTab('create')}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg transition-colors"
                  >
                    Crear Liga
                  </button>
                </div>
                <div className="mt-4">
                  <button
                    onClick={reloadAfterLogin}
                    disabled={loading}
                    className="text-primary-400 hover:text-primary-300 text-sm underline"
                  >
                    {loading ? 'Cargando...' : 'Recargar ligas'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {leaguesWithStandings.map(league => (
                  <LeagueCard key={league.id} league={league} isUserLeague />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'join' && (
          <div className="space-y-6">
            {formErrors.code && (
              <div className="bg-red-600/10 border border-red-600/20 rounded-lg p-3">
                <span className="text-red-400 text-sm">{formErrors.code}</span>
              </div>
            )}

            <div className="bg-dark-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-4">
                Unirse con código de liga
              </h3>
              
              <div className="flex space-x-3">
                <input
                  type="text"
                  placeholder="Introduce el código de la liga"
                  value={searchCode}
                  onChange={(e) => {
                    setSearchCode(e.target.value.toUpperCase());
                    if (formErrors.code) {
                      setFormErrors(prev => ({ ...prev, code: '' }));
                    }
                  }}
                  className="flex-1 px-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-primary-500 focus:outline-none"
                  maxLength={6}
                />
                <button
                  onClick={handleJoinWithCode}
                  disabled={!searchCode.trim() || isSubmitting}
                  className="bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 text-white px-6 py-2 rounded-lg transition-colors flex items-center space-x-2"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Unirse</span>
                  )}
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Ligas Públicas</h3>
              
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
                </div>
              ) : (
                <div className="space-y-4">
                  {formErrors.public && (
                    <div className="bg-red-600/10 border border-red-600/20 rounded-lg p-3">
                      <span className="text-red-400 text-sm">{formErrors.public}</span>
                    </div>
                  )}
                  
                  {publicLeagues
                    .filter(league => !league.isPrivate)
                    .map(league => (
                      <LeagueCard key={league.id} league={league} showJoinButton />
                    ))}
                    
                  {publicLeagues.filter(league => !league.isPrivate).length === 0 && (
                    <div className="text-center py-8">
                      <Search className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                      <p className="text-gray-400">No hay ligas públicas disponibles en este momento</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'create' && (
          <div className="max-w-2xl">
            <div className="bg-dark-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-6">Crear Nueva Liga</h3>
              
              {formErrors.submit && (
                <div className="mb-4 bg-red-600/10 border border-red-600/20 rounded-lg p-3">
                  <span className="text-red-400 text-sm">{formErrors.submit}</span>
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Nombre de la competición *
                  </label>
                  <input
                    type="text"
                    value={newLeagueName}
                    onChange={(e) => {
                      setNewLeagueName(e.target.value);
                      if (formErrors.name) {
                        setFormErrors(prev => ({ ...prev, name: '' }));
                      }
                    }}
                    placeholder="Mínimo 3 caracteres. Máximo 30 caracteres."
                    className={`w-full px-4 py-2 bg-dark-100 border rounded-lg text-white placeholder-gray-400 focus:outline-none transition-colors ${
                      formErrors.name
                        ? 'border-red-500 focus:border-red-400'
                        : 'border-gray-600 focus:border-primary-500'
                    }`}
                    maxLength={30}
                    minLength={3}
                  />
                  <div className="flex justify-between items-center mt-1">
                    <p className="text-xs text-gray-400">
                      {newLeagueName.length}/30 caracteres
                    </p>
                    {formErrors.name && (
                      <p className="text-xs text-red-400">{formErrors.name}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Descripción
                  </label>
                  <textarea
                    value={newLeagueDescription}
                    onChange={(e) => setNewLeagueDescription(e.target.value)}
                    placeholder="La descripción es opcional y puedes editarla en cualquier momento"
                    rows={3}
                    className="w-full px-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-primary-500 focus:outline-none resize-none"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-dark-100 rounded-lg">
                    <div>
                      <h4 className="text-white font-medium">Liga Privada</h4>
                      <p className="text-sm text-gray-400">
                        Solo usuarios con código de invitación pueden unirse
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isPrivateLeague}
                        onChange={(e) => setIsPrivateLeague(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={handleCreateLeague}
                    disabled={newLeagueName.length < 3 || isSubmitting}
                    className="bg-primary-600 hover:bg-primary-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-8 py-3 rounded-lg font-medium transition-colors flex items-center space-x-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creando...</span>
                      </>
                    ) : (
                      <span>Continuar</span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de invitación */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-dark-200 rounded-lg p-6 max-w-md w-full">
            <h3 className="text-white font-semibold mb-4 text-center">Invita a tus amigos</h3>
            <p className="text-gray-400 text-sm mb-4 text-center">
              Comparte este código para que se unan a tu liga
            </p>
            
            <div className="bg-dark-100 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-lg text-yellow-400">{showInviteModal}</span>
                <button
                  onClick={() => handleCopyInviteCode(showInviteModal)}
                  className="bg-primary-600 hover:bg-primary-700 text-white px-3 py-2 rounded transition-colors flex items-center space-x-2"
                >
                  {copiedCode === showInviteModal ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setShowInviteModal(null)}
                className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyLeagues;