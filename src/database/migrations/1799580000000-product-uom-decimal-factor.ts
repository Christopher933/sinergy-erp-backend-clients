import { MigrationInterface, QueryRunner } from 'typeorm';

/** La equivalencia de una unidad acepta decimales (caja de 9.4 kg). Los valores enteros no cambian. */
export class ProductUomDecimalFactor1799580000000 implements MigrationInterface {
  name = 'ProductUomDecimalFactor1799580000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE product_uoms MODIFY COLUMN factor decimal(12,4) NOT NULL DEFAULT 1');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE product_uoms MODIFY COLUMN factor int NOT NULL DEFAULT 1');
  }
}
