import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Unidad externa (transportista contratado) en el catálogo de unidades y carta porte
 * subida por el transportista en el viaje. Las columnas de transportista en shippings
 * (1799450000000) se siguen usando como copia de los datos de la unidad al crear el viaje.
 */
export class ExternalTrucks1799550000000 implements MigrationInterface {
  name = 'ExternalTrucks1799550000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE trucks
        ADD COLUMN is_external tinyint(1) NOT NULL DEFAULT 0,
        ADD COLUMN external_carrier_name varchar(150) NULL,
        ADD COLUMN external_carrier_rfc varchar(13) NULL
    `);
    await queryRunner.query(`
      ALTER TABLE shippings
        ADD COLUMN external_carta_porte_pdf varchar(500) NULL,
        ADD COLUMN external_carta_porte_xml varchar(500) NULL,
        ADD COLUMN external_carta_porte_uuid varchar(36) NULL,
        ADD COLUMN external_carta_porte_uploaded_at timestamp NULL,
        ADD COLUMN external_carta_porte_uploaded_by varchar(36) NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE shippings
        DROP COLUMN external_carta_porte_uploaded_by,
        DROP COLUMN external_carta_porte_uploaded_at,
        DROP COLUMN external_carta_porte_uuid,
        DROP COLUMN external_carta_porte_xml,
        DROP COLUMN external_carta_porte_pdf
    `);
    await queryRunner.query(`
      ALTER TABLE trucks
        DROP COLUMN external_carrier_rfc,
        DROP COLUMN external_carrier_name,
        DROP COLUMN is_external
    `);
  }
}
