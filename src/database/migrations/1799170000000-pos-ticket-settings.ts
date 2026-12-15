import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Configuración del ticket del punto de venta por organización, razón social o sucursal.
 * Sin filas el ticket sale completo como antes. La Góndola de la Venecia arranca con el ticket corto
 * a nivel organización (nombre, productos con su precio y total).
 */
export class PosTicketSettings1799170000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS pos_ticket_settings (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        scope_key varchar(40) NOT NULL,
        fiscal_configuration_id varchar(36) NULL,
        billing_branch_id varchar(36) NULL,
        options json NOT NULL,
        updated_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_pos_ticket_settings_scope (tenant_id, scope_key)
      )
    `);
    await queryRunner.query(
      `INSERT IGNORE INTO pos_ticket_settings (id, tenant_id, scope_key, options)
       VALUES (UUID(), '172792a7-9d86-4b8c-9014-ad6b92b30359', 'org', ?)`,
      [
        JSON.stringify({
          show_rfc: false,
          show_address: false,
          show_phone: false,
          show_column_headers: false,
          show_quantity_price: false,
          show_totals_breakdown: false,
          show_payments: false,
          show_counts: false,
          show_sale_info: false,
          show_customer: false,
          show_notes: false,
          footer_text: '',
          show_invoice_qr: false,
        }),
      ],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS pos_ticket_settings`);
  }
}
