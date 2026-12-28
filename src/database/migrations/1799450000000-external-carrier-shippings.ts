import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Envíos con transportista externo (contratado): no llevan unidad ni chofer propios.
 * La carta porte la emite el transportista, no la empresa.
 */
const COLUMNS: Array<[string, string]> = [
  ['is_external_carrier', 'tinyint(1) NOT NULL DEFAULT 0'],
  ['external_carrier_name', 'varchar(150) NULL'],
  ['external_carrier_rfc', 'varchar(13) NULL'],
];

export class ExternalCarrierShippings1799450000000 implements MigrationInterface {
  name = 'ExternalCarrierShippings1799450000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [column, definition] of COLUMNS) {
      if (!(await queryRunner.hasColumn('shippings', column))) {
        await queryRunner.query(`ALTER TABLE shippings ADD COLUMN ${column} ${definition}`);
      }
    }
    // Las llaves foráneas siguen igual: MySQL permite NULL en una columna con FK.
    await queryRunner.query('ALTER TABLE shippings MODIFY driver_id varchar(36) NULL');
    await queryRunner.query('ALTER TABLE shippings MODIFY truck_id varchar(36) NULL');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const [{ total }] = await queryRunner.query(
      'SELECT COUNT(*) AS total FROM shippings WHERE driver_id IS NULL OR truck_id IS NULL',
    );
    if (Number(total) > 0) {
      throw new Error('Hay envíos con transportista externo sin unidad/chofer; no se puede revertir.');
    }
    await queryRunner.query('ALTER TABLE shippings MODIFY driver_id varchar(36) NOT NULL');
    await queryRunner.query('ALTER TABLE shippings MODIFY truck_id varchar(36) NOT NULL');
    for (const [column] of [...COLUMNS].reverse()) {
      if (await queryRunner.hasColumn('shippings', column)) {
        await queryRunner.query(`ALTER TABLE shippings DROP COLUMN ${column}`);
      }
    }
  }
}
