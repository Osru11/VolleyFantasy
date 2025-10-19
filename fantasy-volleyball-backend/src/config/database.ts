// src/config/database.ts
import mongoose from 'mongoose';

export class DatabaseConnection {
  private static instance: DatabaseConnection;

  private constructor() {}

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public async connect(): Promise<void> {
    try {
      const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/fantasy_volleyball';
      
      console.log('🔗 Intentando conectar a MongoDB...');
      console.log('📍 URI:', uri.replace(/\/\/.*@/, '//***:***@')); // Ocultar credenciales en logs
      
      await mongoose.connect(uri, {
        // Configuraciones optimizadas
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        family: 4, // IPv4
        // Configuraciones adicionales para mejor manejo de errores
        retryWrites: true,
        retryReads: true
      });

      console.log('✅ Conectado a MongoDB exitosamente');
      console.log('📊 Base de datos:', mongoose.connection.db?.databaseName);
      
      // Event listeners
      mongoose.connection.on('error', (err) => {
        console.error('❌ Error de conexión MongoDB:', err.message);
      });

      mongoose.connection.on('disconnected', () => {
        console.log('⚠️ MongoDB desconectado');
      });

      mongoose.connection.on('reconnected', () => {
        console.log('🔄 MongoDB reconectado');
      });

      process.on('SIGINT', async () => {
        await mongoose.connection.close();
        console.log('🔌 Conexión MongoDB cerrada correctamente');
        process.exit(0);
      });

    } catch (error) {
      console.error('❌ Error conectando a MongoDB:');
      
      if (error instanceof Error) {
        console.error('Mensaje:', error.message);
        
        // Mensajes de ayuda específicos según el error
        if (error.message.includes('authentication failed')) {
          console.log('\n💡 Soluciones posibles:');
          console.log('1. Verifica las credenciales en MONGODB_URI');
          console.log('2. Para desarrollo local, usa: mongodb://localhost:27017/fantasy_volleyball');
          console.log('3. Para Docker, usa: mongodb://admin:password123@mongodb:27017/fantasy_volleyball?authSource=admin');
        }
        
        if (error.message.includes('ECONNREFUSED')) {
          console.log('\n💡 MongoDB no está ejecutándose:');
          console.log('1. Para desarrollo: inicia MongoDB localmente');
          console.log('2. Para Docker: ejecuta "docker-compose up mongodb"');
        }
      }
      
      process.exit(1);
    }
  }

  public async disconnect(): Promise<void> {
    try {
      await mongoose.disconnect();
      console.log('🔌 Desconectado de MongoDB');
    } catch (error) {
      console.error('❌ Error al desconectar de MongoDB:', error);
    }
  }

  public isConnected(): boolean {
    return mongoose.connection.readyState === 1;
  }
}