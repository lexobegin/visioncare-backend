import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from '../usuarios/entities/usuario.entity';
import { DispositivoPush } from './entities/dispositivo-push.entity';
import { NotificacionesController } from './notificaciones.controller';
import { NotificacionesService } from './notificaciones.service';

/**
 * ══════════════════════════════════════════════════════
 * Módulo de notificaciones push (expo-server-sdk + FCM V1).
 *
 *   App móvil (login) → POST /notificaciones/token
 *   Panel web (admin) → POST /notificaciones/enviar
 *   Móvil recibe la push → expo-speech la lee 1-2 veces.
 *
 * Exporta NotificacionesService: otros módulos (alertas,
 * incidentes) podrán reutilizarlo para notificar al usuario
 * o a contactos en futuras mejoras.
 * ══════════════════════════════════════════════════════
 */
@Module({
  imports: [TypeOrmModule.forFeature([DispositivoPush, Usuario])],

  controllers: [NotificacionesController],

  providers: [NotificacionesService],

  exports: [NotificacionesService],
})
export class NotificacionesModule {}
