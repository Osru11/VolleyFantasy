import React, { useState } from 'react';
import { Crown, X, ShoppingBag, Star } from 'lucide-react';

const Store: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'store' | 'history'>('store');
  const [ftTokens] = useState(0);

  const storeItems = [
    {
      id: 'no-ads',
      title: 'Juega sin anuncios',
      description: 'Disfruta de Fantasy sin anuncios',
      price: '0,99 €/mes',
      icon: X,
      type: 'subscription'
    },
    {
      id: 'premium',
      title: 'Acceso Fantasy Premium',
      description: 'Disfruta con tus amigos de las nuevas funcionalidades Premium hasta final de temporada',
      price: '29,99 €',
      icon: Crown,
      type: 'premium'
    }
  ];

  return (
    <div className="min-h-screen bg-dark-300">
      {/* Header */}
      <div className="bg-dark-200 border-b border-gray-700">
        <div className="px-4 py-4">
          <h1 className="text-xl font-bold text-white">Tienda</h1>

          {/* Tabs */}
          <div className="flex space-x-1 mt-4">
            <button
              onClick={() => setActiveTab('store')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'store'
                  ? 'bg-dark-300 text-white border-b-2 border-primary-500'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Tienda
            </button>
            
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'history'
                  ? 'bg-dark-300 text-white border-b-2 border-primary-500'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Historial de compras
            </button>
          </div>
        </div>
      </div>

      <div className="p-4">
        {activeTab === 'store' && (
          <div className="space-y-6">
            {/* Productos disponibles */}
            <div className="space-y-4">
              {storeItems.map(item => {
                const IconComponent = item.icon;
                return (
                  <div key={item.id} className="bg-dark-200 rounded-lg p-6">
                    <div className="flex items-center space-x-4">
                      <div className={`w-16 h-16 rounded-lg flex items-center justify-center ${
                        item.type === 'premium' ? 'bg-gradient-to-br from-purple-600 to-blue-600' : 'bg-red-600'
                      }`}>
                        <IconComponent className="w-8 h-8 text-white" />
                      </div>
                      
                      <div className="flex-1">
                        <h3 className="text-white font-semibold text-lg mb-1">
                          {item.title}
                        </h3>
                        <p className="text-gray-400 text-sm mb-3">
                          {item.description}
                        </p>
                        <div className="text-primary-400 font-bold text-lg">
                          {item.price}
                        </div>
                      </div>
                    </div>
                    
                    <button className="w-full mt-4 bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-lg font-medium transition-colors">
                      Comprar
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Tokens FT */}
            <div className="bg-dark-200 rounded-lg p-6 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                  <span className="text-purple-600 font-bold text-sm">FT</span>
                </div>
              </div>
              
              <h3 className="text-white font-semibold text-lg mb-2">
                Tus accesos
              </h3>
              
              <div className="flex items-center justify-center space-x-2 mb-4">
                <div className="w-6 h-6 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-bold">FT</span>
                </div>
                <span className="text-2xl font-bold text-white">{ftTokens}</span>
              </div>
              
              <p className="text-gray-400 text-sm">
                Los tokens FT te permiten acceder a funcionalidades premium
              </p>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="text-center py-12">
              <ShoppingBag className="w-16 h-16 text-gray-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">
                Sin compras previas
              </h3>
              <p className="text-gray-400">
                Cuando realices compras, aparecerán aquí
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Store;