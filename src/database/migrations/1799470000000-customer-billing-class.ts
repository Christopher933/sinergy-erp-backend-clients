import { MigrationInterface, QueryRunner } from 'typeorm';

/** Clasificación del cliente para Facturación. Los que ya trabajaban con remisión conservan esa opción. */
export class CustomerBillingClass1799470000000 implements MigrationInterface {
  name = 'CustomerBillingClass1799470000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('customers', 'billing_class'))) {
      await queryRunner.query(`ALTER TABLE customers ADD COLUMN billing_class varchar(20) NULL`);
    }
    await queryRunner.query(
      `UPDATE customers SET billing_class = IF(credit_enabled = 1, 'remission_credit', 'remission_cash')
        WHERE uses_remissions = 1 AND billing_class IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasColumn('customers', 'billing_class')) {
      await queryRunner.query(`ALTER TABLE customers DROP COLUMN billing_class`);
    }
  }
}
