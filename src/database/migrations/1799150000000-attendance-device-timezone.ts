import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Zona horaria (IANA) por reloj checador. `timezone_offset` pasa a ser el último desfase
 * enviado al reloj; el desfase vigente se calcula con la zona (incluye horario de verano).
 * Los relojes existentes con −8 quedan en Tijuana; el resto en Centro.
 */
export class AttendanceDeviceTimezone1799150000000 implements MigrationInterface {
  name = 'AttendanceDeviceTimezone1799150000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const has = await queryRunner.query(
      `SELECT COUNT(*) AS n FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'attendance_devices' AND COLUMN_NAME = 'timezone'`,
    );
    if (Number(has[0]?.n ?? 0) > 0) return;
    await queryRunner.query(
      `ALTER TABLE attendance_devices
         ADD COLUMN timezone varchar(64) NOT NULL DEFAULT 'America/Tijuana' AFTER location`,
    );
    await queryRunner.query(
      `UPDATE attendance_devices
          SET timezone = CASE
            WHEN timezone_offset IN (-8, -7) THEN 'America/Tijuana'
            ELSE 'America/Mexico_City'
          END`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE attendance_devices DROP COLUMN timezone`);
  }
}
