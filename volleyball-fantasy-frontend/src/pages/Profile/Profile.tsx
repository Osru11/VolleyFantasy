import React, { useState } from 'react';
import { Camera, ChevronRight, Bell, Settings, CreditCard, Shield, HelpCircle, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const Profile: React.FC = () => {
  const { user, logout } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    username: user?.username || '',
    country: user?.country || '',
    region: user?.region || '',
    favoriteTeam: user?.favoriteTeam || ''
  });

  const handleSave = () => {
    // Aquí iría la lógica para guardar los cambios
    console.log('Guardando cambios:', editForm);
    setIsEditing(false);
  };

  const menuItems = [
    {
      icon: Bell,
      title: 'Centro de notificaciones',
      subtitle: 'Gestiona tus notificaciones',
      action: () => console.log('Notificaciones')
    },
    {
      icon: Settings,
      title: 'Centro de preferencias Publicidad...',
      subtitle: 'Configura tus preferencias de publicidad',
      action: () => console.log('Preferencias')
    },
    {
      icon: CreditCard,
      title: 'Administrar Suscripción',
      subtitle: 'Gestiona tu suscripción premium',
      action: () => console.log('Suscripción')
    },
    {
      icon: Shield,
      title: 'Gestión de consentimientos',
      subtitle: 'Gestiona tus datos personales',
      action: () => console.log('Consentimientos')
    }
  ];

  return (
    <div className="min-h-screen bg-dark-300">
      {/* Header */}
      <div className="bg-dark-200 border-b border-gray-700">
        <div className="px-4 py-4">
          <h1 className="text-xl font-bold text-white">Perfil</h1>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Información del usuario */}
        <div className="bg-dark-200 rounded-lg p-6">
          <div className="flex items-center space-x-4 mb-6">
            <div className="relative">
              <div className="w-20 h-20 bg-gray-600 rounded-full flex items-center justify-center">
                <span className="text-2xl text-white font-bold">
                  {user?.username?.charAt(0)}
                </span>
              </div>
              <button className="absolute bottom-0 right-0 w-6 h-6 bg-primary-600 rounded-full flex items-center justify-center">
                <Camera className="w-3 h-3 text-white" />
              </button>
            </div>
            
            <div className="flex-1">
              <h2 className="text-xl font-bold text-white">{user?.username}</h2>
              <p className="text-gray-400">{user?.email}</p>
            </div>
          </div>

          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Cambiar alias
                </label>
                <input
                  type="text"
                  value={editForm.username}
                  onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white focus:border-primary-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  ¿En qué país vives?
                </label>
                <select
                  value={editForm.country}
                  onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white focus:border-primary-500 focus:outline-none"
                >
                  <option value="España">España</option>
                  <option value="Argentina">Argentina</option>
                  <option value="México">México</option>
                  <option value="Colombia">Colombia</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Región del juego
                </label>
                <select
                  value={editForm.region}
                  onChange={(e) => setEditForm({ ...editForm, region: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white focus:border-primary-500 focus:outline-none"
                >
                  <option value="España">España</option>
                  <option value="Internacional">Internacional</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white mb-2">
                  Equipo favorito
                </label>
                <select
                  value={editForm.favoriteTeam}
                  onChange={(e) => setEditForm({ ...editForm, favoriteTeam: e.target.value })}
                  className="w-full px-4 py-2 bg-dark-100 border border-gray-600 rounded-lg text-white focus:border-primary-500 focus:outline-none"
                >
                  <option value="Real Madrid Club de Fútbol">Real Madrid Club de Fútbol</option>
                  <option value="FC Barcelona">FC Barcelona</option>
                  <option value="Atlético de Madrid">Atlético de Madrid</option>
                  <option value="Sevilla FC">Sevilla FC</option>
                </select>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={handleSave}
                  className="flex-1 bg-primary-600 hover:bg-primary-700 text-white py-2 rounded-lg transition-colors"
                >
                  Guardar
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between py-2">
                <div>
                  <span className="text-white font-medium">Cambiar alias</span>
                  <p className="text-gray-400 text-sm">{user?.username}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>

              <div className="flex items-center justify-between py-2">
                <div>
                  <span className="text-white font-medium">¿En qué país vives?</span>
                  <p className="text-gray-400 text-sm">{user?.country}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>

              <div className="flex items-center justify-between py-2">
                <div>
                  <span className="text-white font-medium">Región del juego</span>
                  <p className="text-gray-400 text-sm">{user?.region}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>

              <div className="flex items-center justify-between py-2">
                <div>
                  <span className="text-white font-medium">Equipo favorito</span>
                  <p className="text-gray-400 text-sm">{user?.favoriteTeam}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </div>

              <button
                onClick={() => setIsEditing(true)}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white py-2 rounded-lg transition-colors mt-4"
              >
                Editar Perfil
              </button>
            </div>
          )}
        </div>

        {/* Menú de opciones */}
        <div className="bg-dark-200 rounded-lg overflow-hidden">
          {menuItems.map((item, index) => (
            <button
              key={index}
              onClick={item.action}
              className={`w-full flex items-center justify-between p-4 hover:bg-dark-100 transition-colors ${
                index < menuItems.length - 1 ? 'border-b border-gray-700' : ''
              }`}
            >
              <div className="flex items-center space-x-3">
                <item.icon className="w-5 h-5 text-gray-400" />
                <div className="text-left">
                  <p className="text-white font-medium">{item.title}</p>
                  {item.subtitle && (
                    <p className="text-gray-400 text-sm">{item.subtitle}</p>
                  )}
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </button>
          ))}
        </div>

        {/* Información de la app */}
        <div className="bg-dark-200 rounded-lg p-4">
          <div className="text-center text-gray-400 text-sm">
            <p>LALIGA FANTASY v5.3.0.3</p>
          </div>
        </div>

        {/* Cerrar sesión */}
        <button
          onClick={logout}
          className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
        >
          <LogOut className="w-5 h-5" />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </div>
  );
};

export default Profile;