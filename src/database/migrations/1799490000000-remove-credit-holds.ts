import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Se quita la autorización de crédito: no es parte del proceso.
 * Su permiso queda solo para administrar los envíos de estado de cuenta de cualquier cliente.
 */
export class RemoveCreditHolds1799490000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS sales_order_credit_holds');
    await queryRunner.query('DROP TABLE IF EXISTS customer_credit_agreements');
    await queryRunner.query(
      `UPDATE control_desk_settings SET fields = JSON_REMOVE(fields, '$.credit_hold') WHERE JSON_EXTRACT(fields, '$.credit_hold') IS NOT NULL`,
    );
    await queryRunner.query(
      `UPDATE rbac_permissions p INNER JOIN modules m ON m.id = p.module_id AND m.code = 'accounting'
          SET p.action = 'ManageStatements', p.description = 'Programar estados de cuenta de cualquier cliente'
        WHERE p.action = 'ApproveCredit'`,
    );
  }

  public async down(): Promise<void> {
    // La función se retiró; no se vuelve a crear.
  }
}
