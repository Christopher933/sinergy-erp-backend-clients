import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Checador (ZKTeco ADMS): relojes por organización y checadas ligadas a empleados.
 */
export class AttendanceDevicesPunches1799130000000 implements MigrationInterface {
  name = 'AttendanceDevicesPunches1799130000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasTable('attendance_devices'))) {
      await queryRunner.query(`
        CREATE TABLE attendance_devices (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          tenant_id VARCHAR(36) NOT NULL,
          serial_number VARCHAR(50) NOT NULL,
          name VARCHAR(120) NOT NULL,
          location VARCHAR(150) NULL,
          timezone_offset SMALLINT NOT NULL DEFAULT -6,
          is_active TINYINT(1) NOT NULL DEFAULT 1,
          last_seen_at DATETIME NULL,
          last_ip VARCHAR(64) NULL,
          device_info JSON NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE INDEX UQ_attendance_devices_serial (serial_number),
          INDEX IDX_attendance_devices_tenant (tenant_id)
        )
      `);
    }
    if (!(await queryRunner.hasTable('attendance_punches'))) {
      await queryRunner.query(`
        CREATE TABLE attendance_punches (
          id VARCHAR(36) NOT NULL PRIMARY KEY,
          tenant_id VARCHAR(36) NOT NULL,
          device_id VARCHAR(36) NOT NULL,
          employee_id VARCHAR(36) NULL,
          device_pin VARCHAR(30) NOT NULL,
          punched_at DATETIME NOT NULL,
          punch_date DATE NOT NULL,
          punch_state SMALLINT NOT NULL DEFAULT 0,
          verify_type SMALLINT NOT NULL DEFAULT 0,
          raw_line VARCHAR(255) NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          UNIQUE INDEX UQ_attendance_punch (device_id, device_pin, punched_at),
          INDEX IDX_attendance_punch_tenant_date (tenant_id, punch_date),
          INDEX IDX_attendance_punch_employee (employee_id, punch_date)
        )
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS attendance_punches`);
    await queryRunner.query(`DROP TABLE IF EXISTS attendance_devices`);
  }
}
