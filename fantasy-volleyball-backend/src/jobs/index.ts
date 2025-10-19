// src/jobs/index.ts - ARCHIVO PRINCIPAL DE JOBS
import { NotificationService } from '@/services/notificationService';
import { MarketJobs } from './marketJobs';

let marketJobs: MarketJobs;

export function startScheduledJobs(notificationService: NotificationService): void {
  console.log('🚀 Iniciando trabajos programados...');
  
  // Inicializar jobs del mercado
  marketJobs = new MarketJobs(notificationService);
  marketJobs.startAllJobs();
  
  console.log('✅ Todos los trabajos programados iniciados');
}

export function stopScheduledJobs(): void {
  console.log('🛑 Deteniendo trabajos programados...');
  // Aquí podrías añadir lógica para detener los cron jobs si fuera necesario
}

export { marketJobs };