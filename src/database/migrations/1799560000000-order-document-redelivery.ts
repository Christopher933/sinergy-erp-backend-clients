import { MigrationInterface, QueryRunner } from 'typeorm';

/** La N de una reposición queda ligada a esa entrega; la factura de la orden no cambia. */
export class OrderDocumentRedelivery1799560000000 implements MigrationInterface {
  name = 'OrderDocumentRedelivery1799560000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (await queryRunner.hasColumn('order_documents', 'redelivery_id')) return;
    await queryRunner.query(`
      ALTER TABLE order_documents
        ADD COLUMN redelivery_id varchar(36) NULL,
        ADD INDEX idx_order_documents_redelivery (redelivery_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('order_documents', 'redelivery_id'))) return;
    await queryRunner.query('ALTER TABLE order_documents DROP INDEX idx_order_documents_redelivery, DROP COLUMN redelivery_id');
  }
}
