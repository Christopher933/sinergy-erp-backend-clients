import { MigrationInterface, QueryRunner } from 'typeorm';

const TABLE = 'fiscal_configurations';
const LA_VERDULERIA = '008ca9b9-cd03-44f8-97fc-2830b8f5ec04';

/** Recibo electrónico de pago (CEP) con el color y los datos de contacto de cada razón social. */
export class PaymentReceiptFormat1799430000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn(TABLE, 'payment_receipt_color'))) {
      await queryRunner.query(`ALTER TABLE ${TABLE} ADD COLUMN payment_receipt_color varchar(7) NULL`);
    }
    if (!(await queryRunner.hasColumn(TABLE, 'payment_receipt_contact'))) {
      await queryRunner.query(`ALTER TABLE ${TABLE} ADD COLUMN payment_receipt_contact varchar(200) NULL`);
    }
    await queryRunner.query(
      `UPDATE ${TABLE} SET payment_receipt_color = ?, payment_receipt_contact = ? WHERE id = ? AND payment_receipt_color IS NULL`,
      ['#0b6b0b', 'ventas@laverduleria.com.mx\nTel. 664 103 6262    Cel. 664 407 35 64', LA_VERDULERIA],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE ${TABLE} DROP COLUMN payment_receipt_contact, DROP COLUMN payment_receipt_color`);
  }
}
