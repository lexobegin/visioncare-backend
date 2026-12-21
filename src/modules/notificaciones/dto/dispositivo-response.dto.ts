import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * ══════════════════════════════════════════════════════
 * Respuestas de Notificaciones Push (documentación Swagger).
 * ══════════════════════════════════════════════════════
 */

/** Un dispositivo registrado de un usuario */
export class DispositivoResponseDto {
  @ApiProperty({ example: 3 })
  id_dispositivo: number;

  @ApiProperty({ example: 12 })
  id_usuario: number;

  @ApiProperty({ example: 'maria@correo.com' })
  correo: string;

  @ApiProperty({ example: 'USUARIO', enum: ['USUARIO', 'ADMIN', 'INSTITUCION'] })
  rol: string;

  @ApiProperty({ example: 'ACTIVO', enum: ['ACTIVO', 'INACTIVO', 'BLOQUEADO'] })
  estado: string;

  @ApiProperty({ example: 'ANDROID', enum: ['ANDROID', 'IOS'] })
  plataforma: string;

  @ApiProperty({
    example: 'ExpoPushToken[abcd…wxyz]',
    description: 'Token con zona media oculta (privacidad)',
  })
  token_mascarado: string;

  @ApiPropertyOptional({ example: '2026-12-20T14:30:00.000Z' })
  ultimo_registro: Date;

  @ApiPropertyOptional({ example: false })
  activo: boolean;
}

/** Resultado de un envío de push */
export class ResultadoPushDto {
  @ApiProperty({ example: 2, description: 'Dispositivos a los que llegó' })
  enviados: number;

  @ApiProperty({ example: 0, description: 'Dispositivos con error' })
  fallos: number;

  @ApiProperty({ example: 2 })
  total: number;

  @ApiPropertyOptional({
    example: ['ExpoPushToken[aa…] → DeviceNotRegistered'],
    description: 'Errores por token (si los hubo)',
  })
  errores?: string[];
}

/** Respuesta del registro de token */
export class RegistroTokenResponseDto {
  @ApiProperty({ example: true })
  registrado: boolean;

  @ApiProperty({ example: 3 })
  id_dispositivo: number;

  @ApiProperty({
    example: 'Token registrado. Las notificaciones llegarán a este dispositivo.',
  })
  mensaje: string;
}
