import { MigrationInterface, QueryRunner } from 'typeorm';

const OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci';
const ACTION = 'ApproveCredit';
const VERDULERIA = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

/** Autorización de crédito con acuerdos de pago, y programación por cliente. La regla solo se enciende en la empresa que la pidió. */
export class CreditHolds1799460000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS customer_credit_agreements (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        party_key varchar(60) NOT NULL,
        customer_id int NOT NULL,
        promised_date date NOT NULL,
        max_debt decimal(14,2) NOT NULL,
        note varchar(500) NOT NULL,
        created_by varchar(36) NOT NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        cancelled_at timestamp NULL,
        cancelled_by varchar(36) NULL,
        PRIMARY KEY (id),
        KEY idx_credit_agreement_party (tenant_id, party_key, promised_date),
        CONSTRAINT fk_credit_agreement_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE,
        CONSTRAINT fk_credit_agreement_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS sales_order_credit_holds (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        sales_order_id varchar(36) NOT NULL,
        customer_id int NOT NULL,
        status varchar(12) NOT NULL DEFAULT 'pending',
        reasons varchar(60) NOT NULL,
        order_total decimal(14,2) NOT NULL DEFAULT 0,
        overdue decimal(14,2) NOT NULL DEFAULT 0,
        debt decimal(14,2) NOT NULL DEFAULT 0,
        credit_limit decimal(14,2) NULL,
        agreement_id varchar(36) NULL,
        note varchar(500) NULL,
        decided_by varchar(36) NULL,
        decided_at timestamp NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_credit_hold_order (sales_order_id),
        KEY idx_credit_hold_status (tenant_id, status),
        CONSTRAINT fk_credit_hold_order FOREIGN KEY (sales_order_id) REFERENCES inv_s_sales_orders (id) ON DELETE CASCADE,
        CONSTRAINT fk_credit_hold_agreement FOREIGN KEY (agreement_id) REFERENCES customer_credit_agreements (id) ON DELETE SET NULL
      ) ${OPTIONS}`);
    // Recordatorios por razón social: estado de cuenta y facturación de remisiones.
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS acc_customer_schedules (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        party_key varchar(60) NOT NULL,
        customer_id int NOT NULL,
        kind varchar(12) NOT NULL,
        frequency varchar(12) NOT NULL,
        month_day tinyint unsigned NOT NULL,
        next_date date NULL,
        note varchar(200) NULL,
        last_done_at timestamp NULL,
        last_done_by varchar(36) NULL,
        updated_by varchar(36) NOT NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_customer_schedule (tenant_id, party_key, kind),
        CONSTRAINT fk_customer_schedule_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE,
        CONSTRAINT fk_customer_schedule_customer FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
      ) ${OPTIONS}`);
    await queryRunner.query(
      `INSERT INTO rbac_permissions (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
       SELECT UUID(), base.entity_registry_id, base.module_id, ?, 'Autorizar órdenes a crédito y acuerdos de pago', 1, NOW(), NOW()
         FROM rbac_permissions base INNER JOIN modules m ON m.id = base.module_id AND m.code = 'accounting'
        WHERE base.action = 'ManageReceivables'
          AND NOT EXISTS (SELECT 1 FROM (SELECT module_id, action FROM rbac_permissions) p WHERE p.module_id = base.module_id AND p.action = ?)`,
      [ACTION, ACTION],
    );
    // Quien ya aplica pagos también autoriza; después se puede quitar por rol.
    await queryRunner.query(
      `INSERT INTO rbac_role_permissions (id, role_id, permission_id)
       SELECT UUID(), rp.role_id, target.id
         FROM rbac_role_permissions rp
         INNER JOIN rbac_permissions base ON base.id = rp.permission_id AND base.action = 'ManageReceivables'
         INNER JOIN modules m ON m.id = base.module_id AND m.code = 'accounting'
         INNER JOIN rbac_permissions target ON target.module_id = base.module_id AND target.action = ?
         LEFT JOIN (SELECT role_id, permission_id FROM rbac_role_permissions) existing
           ON existing.role_id = rp.role_id AND existing.permission_id = target.id
        WHERE existing.role_id IS NULL`,
      [ACTION],
    );
    await queryRunner.query(
      `UPDATE control_desk_settings SET fields = JSON_SET(fields, '$.credit_hold', CAST('true' AS JSON)), updated_at = NOW() WHERE tenant_id = ?`,
      [VERDULERIA],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE control_desk_settings SET fields = JSON_REMOVE(fields, '$.credit_hold')`);
    await queryRunner.query(
      `DELETE rp FROM rbac_role_permissions rp INNER JOIN rbac_permissions p ON p.id = rp.permission_id
        INNER JOIN modules m ON m.id = p.module_id WHERE m.code = 'accounting' AND p.action = ?`,
      [ACTION],
    );
    await queryRunner.query(
      `DELETE p FROM rbac_permissions p INNER JOIN modules m ON m.id = p.module_id WHERE m.code = 'accounting' AND p.action = ?`,
      [ACTION],
    );
    await queryRunner.query('DROP TABLE IF EXISTS acc_customer_schedules');
    await queryRunner.query('DROP TABLE IF EXISTS sales_order_credit_holds');
    await queryRunner.query('DROP TABLE IF EXISTS customer_credit_agreements');
  }
}
