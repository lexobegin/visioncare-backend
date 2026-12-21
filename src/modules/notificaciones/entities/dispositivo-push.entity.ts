import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  BigIntPKColumn,
  BigIntTransformer,
} from '../../../common/transformers/bigint.transformer';
import { Usuario } from '../../usuarios/entities/usuario.entity';

/** Plataformas soportadas por expo-notifications */
export type PlataformaDispositivo = 'ANDROID' | 'IOS';

/**
 * ══════════════════════════════════════════════════════
 * Entidad: dispositivos_push — tokens de notificación push
 * de la app móvil (Expo Push Token por instalación).
 *
 * Un usuario puede tener varios dispositivos (tableta +
 * teléfono). El token se (re)registra cada vez que la app
 * inicia sesión; el mismo token puede cambiar de usuario si
 * el dispositivo se re-registra (upsert por token).
 *
 * Tabla nueva (NO viene del modelo SQL original): con
 * synchronize=true en desarrollo se crea automáticamente.
 * Para producción, el SQL de migración está en el README
 * de Notificaciones Push.
 * ══════════════════════════════════════════════════════
 */
@Entity('dispositivos_push')
export class DispositivoPush {
  @PrimaryGeneratedColumn(BigIntPKColumn)
  id_dispositivo: number;

  /** Propietario del dispositivo (FK → usuarios, CASCADE) */
  @Column({
    name: 'id_usuario',
    type: 'bigint',
    transformer: BigIntTransformer,
  })
  id_usuario: number;

  /** ExpoPushToken[...] — único por instalación de la app */
  @Column('varchar', { length: 120, unique: true })
  expo_push_token: string;

  /** 'ANDROID' | 'IOS' */
  @Column('varchar', { length: 10, default: 'ANDROID' })
  plataforma: PlataformaDispositivo;

  /**
   * Un dispositivo se desactiva (no se borra) cuando Expo
   * reporta 'DeviceNotRegistered' al enviar una push.
   */
  @Column('boolean', { default: true })
  activo: boolean;

  /** Último registro/renovación del token (cada login lo renueva) */
  @Column('timestamptz', { default: () => 'CURRENT_TIMESTAMP' })
  ultimo_registro: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  created_at: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updated_at: Date;

  /** Usuario propietario (para el listado del panel web) */
  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_usuario' })
  usuario: Usuario;
}
