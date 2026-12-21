import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/decorators';
import {
  DispositivoResponseDto,
  EnviarPushDto,
  RegistroTokenResponseDto,
  RegistrarTokenDto,
  ResultadoPushDto,
} from './dto';
import { NotificacionesService } from './notificaciones.service';

/**
 * ══════════════════════════════════════════════════════
 * Endpoints de notificaciones push:
 *
 *   PROPIOS (cualquier usuario autenticado):
 *     POST /notificaciones/token → registra el token del
 *          dispositivo actual (la app móvil lo llama tras
 *          iniciar sesión).
 *
 *   ADMINISTRACIÓN (ADMIN / INSTITUCION):
 *     GET  /notificaciones/dispositivos → dispositivos
 *          registrados con usuario dueño (para el panel web).
 *     POST /notificaciones/enviar → envía una push al
 *          dispositivo del usuario; el móvil la lee en voz
 *          alta 1 o 2 veces (campo `veces`).
 * ══════════════════════════════════════════════════════
 */
@ApiTags('Notificaciones Push')
@ApiBearerAuth('JWT-auth')
@Controller('notificaciones')
export class NotificacionesController {
  constructor(
    private readonly notificacionesService: NotificacionesService,
  ) {}

  /**
   * CU nuevo — Registro del token de notificaciones del
   * dispositivo actual. Se llama en cada inicio de sesión
   * (el token puede rotar por reinstalación de la app).
   */
  @Post('token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Registrar el token push del dispositivo actual',
    description:
      'La app móvil envía el ExpoPushToken obtenido con expo-notifications. ' +
      'Upsert por token: si el dispositivo ya estaba registrado pasa al usuario actual.',
  })
  @ApiResponse({ status: 200, type: RegistroTokenResponseDto })
  @ApiResponse({ status: 400, description: 'Token con formato inválido' })
  async registrarToken(
    @CurrentUser('id_usuario') idUsuario: number,
    @Body() dto: RegistrarTokenDto,
  ): Promise<RegistroTokenResponseDto> {
    return this.notificacionesService.registrarToken(idUsuario, dto);
  }

  /**
   * CU nuevo — Dispositivos con notificaciones registradas
   * (panel web: elegir a quién enviar la alerta).
   */
  @Get('dispositivos')
  @Roles('ADMIN', 'INSTITUCION')
  @ApiOperation({
    summary: 'Listar dispositivos push registrados (ADMIN/INSTITUCION)',
  })
  @ApiResponse({ status: 200, type: [DispositivoResponseDto] })
  async listarDispositivos(): Promise<DispositivoResponseDto[]> {
    return this.notificacionesService.listarDispositivos();
  }

  /**
   * CU nuevo — Enviar una notificación push al usuario.
   * El móvil la recibe, la muestra y la LEE EN VOZ (1 o 2 veces).
   */
  @Post('enviar')
  @HttpCode(HttpStatus.OK)
  @Roles('ADMIN', 'INSTITUCION')
  @ApiOperation({
    summary: 'Enviar push a un usuario (ADMIN/INSTITUCION)',
    description:
      'Llega a todos los dispositivos activos del usuario. El campo `veces` ' +
      'indica cuántas veces la app debe leer el mensaje en voz alta (1 o 2).',
  })
  @ApiResponse({ status: 200, type: ResultadoPushDto })
  @ApiResponse({
    status: 400,
    description: 'El usuario no tiene dispositivos registrados',
  })
  async enviarPush(@Body() dto: EnviarPushDto): Promise<ResultadoPushDto> {
    return this.notificacionesService.enviarPush(dto);
  }
}
