import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

/**
 * ══════════════════════════════════════════════════════
 * DTO: POST /notificaciones/enviar (ADMIN / INSTITUCION)
 *
 * Caso de uso: el contacto de confianza no logra responder
 * del usuario no vidente → el contacto avisa al admin o a
 * la institución → el admin envía una push al dispositivo
 * del usuario. Al llegar al móvil la app la LEE EN VOZ
 * (expo-speech) 1 o 2 veces (campo `veces`).
 * ══════════════════════════════════════════════════════
 */
export class EnviarPushDto {
  @ApiProperty({
    minimum: 1,
    example: 12,
    description: 'Usuario destinatario (id_usuario)',
  })
  @Type(() => Number)
  @IsInt({ message: 'id_usuario debe ser un número entero.' })
  @Min(1, { message: 'id_usuario debe ser mayor o igual a 1.' })
  id_usuario: number;

  @ApiProperty({
    example: 'Mensaje de tu institución',
    description: 'Título de la notificación (máx. 80)',
  })
  @IsString({ message: 'titulo debe ser texto.' })
  @MinLength(3, { message: 'titulo debe tener al menos 3 caracteres.' })
  @MaxLength(80, { message: 'titulo no puede superar 80 caracteres.' })
  titulo: string;

  @ApiProperty({
    example:
      'Tu contacto de confianza está buscándote. Responde en la app o llámalo.',
    description:
      'Mensaje que se muestra Y se lee en voz alta en el móvil (máx. 300)',
  })
  @IsString({ message: 'cuerpo debe ser texto.' })
  @MinLength(3, { message: 'cuerpo debe tener al menos 3 caracteres.' })
  @MaxLength(300, { message: 'cuerpo no puede superar 300 caracteres.' })
  cuerpo: string;

  @ApiPropertyOptional({
    enum: [1, 2],
    default: 1,
    description: 'Veces que el móvil lee el mensaje en voz alta (1 o 2)',
  })
  @Type(() => Number)
  @IsIn([1, 2], { message: 'veces solo puede ser 1 o 2.' })
  veces?: 1 | 2;

  @ApiPropertyOptional({
    example: { origen: 'institucion' },
    description: 'Datos extra (opcionales) incluidos en la notificación',
  })
  @IsOptional()
  @IsObject({ message: 'datos debe ser un objeto.' })
  datos?: Record<string, string>;
}
