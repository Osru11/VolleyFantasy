// src/server.ts
import './alias';
import { createServer } from 'http';
import { Server } from 'socket.io';
import App from './app';
import { config } from '@/config';
import { SocketManager } from '@/websocket/socketManager';
import { NotificationService } from '@/services/notificationService';
import { startScheduledJobs } from '@/jobs';

async function startServer() {
  try {
    console.log('🔄 Iniciando Fantasy Volleyball Backend...');

    // Crear aplicación
    const app = new App();
    
    // Conectar a la base de datos
    console.log('📊 Conectando a la base de datos...');
    await app.connectDatabase();

    // Crear servidor HTTP
    const httpServer = createServer(app.app);

    // Configurar Socket.IO
    console.log('🔌 Configurando WebSocket...');
    const io = new Server(httpServer, {
      cors: {
        origin: config.corsOrigin.split(','),
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    // Inicializar gestores de WebSocket
    const socketManager = new SocketManager(io);
    const notificationService = new NotificationService(io);

    // Iniciar tareas programadas
    console.log('⏰ Iniciando tareas programadas...');
    startScheduledJobs(notificationService);

    // Iniciar servidor
    const port = config.port;
    httpServer.listen(port, () => {
      console.log('✅ Servidor iniciado exitosamente');
      console.log(`🚀 HTTP Server: http://localhost:${port}`);
      console.log(`🔌 WebSocket Server: ws://localhost:${port}`);
      console.log(`📊 API Health: http://localhost:${port}/api/v1/health`);
      console.log(`📚 API Docs: http://localhost:${port}/api/v1`);
    });

    // Manejo de cierre graceful
    process.on('SIGTERM', async () => {
      console.log('🔄 Cerrando servidor...');
      httpServer.close(async () => {
        console.log('✅ Servidor cerrado');
        process.exit(0);
      });
    });

    process.on('SIGINT', async () => {
      console.log('🔄 Cerrando servidor...');
      httpServer.close(async () => {
        console.log('✅ Servidor cerrado');
        process.exit(0);
      });
    });

    // Manejo de errores no capturados
    process.on('unhandledRejection', (reason, promise) => {
      console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
      // En producción, registrar el error y cerrar gracefully
      if (config.nodeEnv === 'production') {
        process.exit(1);
      }
    });

    process.on('uncaughtException', (error) => {
      console.error('❌ Uncaught Exception:', error);
      process.exit(1);
    });

  } catch (error) {
    console.error('❌ Error iniciando servidor:', error);
    process.exit(1);
  }
}

// Iniciar servidor
startServer();