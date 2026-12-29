import { MigrationInterface, QueryRunner } from 'typeorm';

/** Remisión y factura público dejan de separarse en crédito y contado. No se puede deshacer: el detalle se pierde. */
export class CustomerBillingClassFourOptions1799480000000 implements MigrationInterface {
  name = 'CustomerBillingClassFourOptions1799480000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE customers SET billing_class = 'remission' WHERE billing_class IN ('remission_credit', 'remission_cash')`,
    );
    await queryRunner.query(
      `UPDATE customers SET billing_class = 'public' WHERE billing_class IN ('public_credit', 'public_cash')`,
    );
  }

  public async down(): Promise<void> {
    // Sin vuelta atrás.
  }
}
