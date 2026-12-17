import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Código postal del domicilio fiscal de la razón social (constancia de situación fiscal).
 * La carta porte lo manda en DomicilioFiscalReceptor; antes iba el CP de la sucursal de salida
 * y el SAT rechazaba los viajes de sucursales con otro CP (CFDI40147).
 * Se llena con el CP de la sucursal con la que esa razón ya timbró una carta porte (el SAT lo aceptó).
 */
export class FiscalPostalCode1799250000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: unknown[] = await queryRunner.query(`SHOW COLUMNS FROM fiscal_configurations LIKE 'fiscal_postal_code'`);
    if (!columns.length) {
      await queryRunner.query(`ALTER TABLE fiscal_configurations ADD COLUMN fiscal_postal_code VARCHAR(5) NULL`);
    }
    await queryRunner.query(
      `UPDATE fiscal_configurations fc
         JOIN (
           SELECT b.fiscal_configuration_id AS id, MIN(b.postal_code) AS cp
             FROM shippings s
             JOIN billing_branches b ON b.id = s.origin_billing_branch_id
            WHERE s.carta_porte_uuid IS NOT NULL AND b.postal_code REGEXP '^[0-9]{5}$'
            GROUP BY b.fiscal_configuration_id
           HAVING COUNT(DISTINCT b.postal_code) = 1
         ) ok ON ok.id = fc.id
          SET fc.fiscal_postal_code = ok.cp
        WHERE fc.fiscal_postal_code IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE fiscal_configurations DROP COLUMN fiscal_postal_code`);
  }
}
