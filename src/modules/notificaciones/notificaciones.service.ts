import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Expo, { ExpoPushMessage, ExpoPushTicket } from 'expo-server-sdk';
import { In, Repository } from 'typeorm';

import {
  DispositivoResponseDto,
  RegistroTokenResponseDto,
  ResultadoPushDto,
} from './dto';
import { EnviarPushDto, RegistrarTokenDto } from './dto';
import { DispositivoPush } from './entities/dispositivo-push.entity';
import { Usuario } from '../usuarios/entities/usuario.entity';

/** Canal de Android sobre el que llegan estas push (lo crea la app móvil) */
export const CANAL_PUSH = 'visioncare-alertas';

/**
 * ══════════════════════════════════════════════════════
 * Notificaciones Push — expo-server-sdk (FCM por debajo).
 *
 * Caso de uso (CU nuevo — asistencia remota):
 *   el contacto de confianza no logra responder del usuario
 *   no vidente → avisa al ADMIN o a la INSTITUCION → estos
 *   envían una push al dispositivo del usuario → la app móvil
 *   la recibe y la LEE EN VOZ (expo-speech) 1 o 2 veces.
 *
 * Funciona sin claves propias en el backend: las credenciales
 * FCM (V1) viven en la cuenta de Expo (ver README). El backend
 * solo necesita el token ExpoPushToken del dispositivo.
 * ══════════════════════════════════════════════════════
 */
@Injectable()
export class NotificacionesService {
  private readonly logger = new Logger(NotificacionesService.name);
  private readonly expo = new Expo();

  constructor(
    @InjectRepository(DispositivoPush)
    private readonly dispositivosRepo: Repository<DispositivoPush>,
    @InjectRepository(Usuario)
    private readonly usuariosRepo: Repository<Usuario>,
  ) {}

  // ─── Registro de token (lo llama la app móvil al iniciar sesión) ───

  /**
   * Registra (o renueva) el ExpoPushToken del dispositivo del
   * usuario autenticado. Upsert por token: si el mismo teléfono
   * cambia de usuario, el token pasa al nuevo dueño y se
   * reactiva (evita filas huérfanas por reinstalaciones).
   */
  async registrarToken(
    idUsuario: number,
    dto: RegistrarTokenDto,
  ): Promise<RegistroTokenResponseDto> {
    const token = dto.expo_push_token.trim();

    // Validación adicional con el SDK (defensa en profundidad
    // más allá del @Matches del DTO)
    if (!Expo.isExpoPushToken(token)) {
      throw new BadRequestException(
        'expo_push_token no es un token Expo válido (formato ExpoPushToken[...]).',
      );
    }

    const usuario = await this.usuariosRepo.findOne({
      where: { id_usuario: idUsuario },
    });
    if (!usuario) {
      throw new NotFoundException('El usuario autenticado no existe.');
    }

    const existente = await this.dispositivosRepo.findOne({
      where: { expo_push_token: token },
    });

    let dispositivo: DispositivoPush;
    if (existente) {
      existente.id_usuario = idUsuario;
      existente.plataforma = dto.plataforma ?? existente.plataforma;
      existente.activo = true;
      existente.ultimo_registro = new Date();
      dispositivo = await this.dispositivosRepo.save(existente);
      this.logger.log(
        `Token renovado para usuario ${idUsuario} (dispositivo ${existente.id_dispositivo})`,
      );
    } else {
      dispositivo = await this.dispositivosRepo.save(
        this.dispositivosRepo.create({
          id_usuario: idUsuario,
          expo_push_token: token,
          plataforma: dto.plataforma ?? 'ANDROID',
          activo: true,
          ultimo_registro: new Date(),
        }),
      );
      this.logger.log(
        `Nuevo dispositivo push ${dispositivo.id_dispositivo} para usuario ${idUsuario}`,
      );
    }

    return {
      registrado: true,
      id_dispositivo: dispositivo.id_dispositivo,
      mensaje:
        'Token registrado. Las notificaciones llegarán a este dispositivo.',
    };
  }

  // ─── Listado para el panel web (ADMIN / INSTITUCION) ───

  /** Dispositivos registrados con datos del usuario dueño. */
  async listarDispositivos(): Promise<DispositivoResponseDto[]> {
    const dispositivos = await this.dispositivosRepo.find({
      relations: { usuario: true },
      order: { created_at: 'DESC' },
    });

    return dispositivos.map((d) => ({
      id_dispositivo: d.id_dispositivo,
      id_usuario: d.id_usuario,
      correo: d.usuario?.correo ?? '(usuario eliminado)',
      rol: d.usuario?.rol ?? 'USUARIO',
      estado: d.usuario?.estado ?? 'ACTIVO',
      plataforma: d.plataforma,
      token_mascarado: this.mascararToken(d.expo_push_token),
      ultimo_registro: d.ultimo_registro,
      activo: d.activo,
    }));
  }

  // ─── Envío de push (ADMIN / INSTITUCION → dispositivo del usuario) ───

  /**
   * Envía una push a TODOS los dispositivos activos del usuario.
   * Además de `titulo` y `cuerpo`, incluye en `data` el número de
   * veces que la app debe leer el mensaje en voz alta (`veces`).
   */
  async enviarPush(dto: EnviarPushDto): Promise<ResultadoPushDto> {
    const usuario = await this.usuariosRepo.findOne({
      where: { id_usuario: dto.id_usuario },
    });
    if (!usuario) {
      throw new NotFoundException(`No existe el usuario ${dto.id_usuario}.`);
    }

    const dispositivos = await this.dispositivosRepo.find({
      where: { id_usuario: dto.id_usuario, activo: true },
    });

    if (dispositivos.length === 0) {
      throw new BadRequestException(
        'El usuario no tiene dispositivos con notificaciones registradas ' +
          '(la app registra el token al iniciar sesión).',
      );
    }

    const mensajes: ExpoPushMessage[] = dispositivos.map((d) => ({
      to: d.expo_push_token,
      sound: 'default',
      title: dto.titulo,
      body: dto.cuerpo,
      data: {
        tipo: 'notificacion_admin',
        veces: dto.veces ?? 1,
        ...(dto.datos ?? {}),
      },
      priority: 'high',
      channelId: CANAL_PUSH,
    }));

    // Expo recomienda enviar en lotes (chunkPushNotifications)
    const chunks = this.expo.chunkPushNotifications(mensajes);

    let enviados = 0;
    const errores: string[] = [];
    const tokensInvalidos = new Set<string>();

    for (const chunk of chunks) {
      try {
        const tickets: ExpoPushTicket[] =
          await this.expo.sendPushNotificationsAsync(chunk);

        // Los tickets llegan en el MISMO orden que los mensajes del chunk
        chunk.forEach((mensaje, i) => {
          const ticket = tickets[i];
          if (!ticket) return;
          if (ticket.status === 'ok') {
            enviados += 1;
            return;
          }
          errores.push(
            `${String(ticket.details?.error ?? 'Error desconocido')} → ${ticket.message ?? ''}`.trim(),
          );
          // FCM ya no conoce este dispositivo (app desinstalada)
          // → marcar el token para desactivarlo
          if (ticket.details?.error === 'DeviceNotRegistered') {
            tokensInvalidos.add(String(mensaje.to));
          }
        });
      } catch (error) {
        this.logger.error(
          `Error de red enviando chunk de push: ${error instanceof Error ? error.message : error}`,
        );
        errores.push(
          `Error de red: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    // Limpieza de tokens muertos (FCM los expira al desinstalar)
    if (tokensInvalidos.size > 0) {
      await this.dispositivosRepo.update(
        { expo_push_token: In([...tokensInvalidos]) },
        { activo: false },
      );
    }

    return { enviados, fallos: errores.length, total: dispositivos.length, errores };
  }

  // ─── Utilidades ───

  /** Privacidad en el listado web: ExpoPushToken[ab…xyz] */
  private mascararToken(token: string): string {
    if (token.length <= 22) return token;
    return `${token.slice(0, 15)}…${token.slice(-6)}`;
  }
}
