import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * ══════════════════════════════════════════════════════
 * DTO: POST /notificaciones/token — registro del token de
 * notificaciones push del dispositivo actual.
 *
 * La app móvil lo llama justo después de iniciar sesión.
 * El formato real de un token Expo es:
 *   ExpoPushToken[<36-uuid>]
 * ══════════════════════════════════════════════════════
 */
export class RegistrarTokenDto {
  @ApiProperty({
    example: 'ExpoPushToken[xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx]',
    description: 'Token Expo Push obtenido con expo-notifications',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'expo_push_token debe ser texto.' })
  @IsNotEmpty({ message: 'expo_push_token no puede estar vacío.' })
  @MinLength(10, { message: 'expo_push_token parece incompleto.' })
  @MaxLength(120, { message: 'expo_push_token no puede superar 120 caracteres.' })
  @Matches(/^ExpoPushToken\[[\w-]{8,40}\]$/, {
    message:
      'expo_push_token debe tener el formato ExpoPushToken[...] (obtenido con expo-notifications).',
  })
  expo_push_token: string;

  @ApiPropertyOptional({
    enum: ['ANDROID', 'IOS'],
    default: 'ANDROID',
    description: 'Plataforma del dispositivo',
  })
  @IsOptional()
  @IsIn(['ANDROID', 'IOS'], { message: 'plataforma solo puede ser ANDROID o IOS.' })
  plataforma?: 'ANDROID' | 'IOS';
}
