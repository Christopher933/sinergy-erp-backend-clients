import { MigrationInterface, QueryRunner } from 'typeorm';

const ACTION = 'ManageReceivables';
const OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci';

/** Cuentas por cobrar: agente de cobranza por cliente, cuentas de depósito y pagos de varias facturas. */
export class Receivables1799420000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await queryRunner.hasColumn('customers', 'collection_agent_user_id'))) {
      await queryRunner.query(`
        ALTER TABLE customers
          ADD COLUMN collection_agent_user_id varchar(36) NULL,
          ADD KEY idx_customers_collection_agent (collection_agent_user_id),
          ADD CONSTRAINT fk_customers_collection_agent FOREIGN KEY (collection_agent_user_id) REFERENCES users (id) ON DELETE SET NULL`);
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS acc_bank_accounts (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        fiscal_configuration_id varchar(36) NOT NULL,
        name varchar(80) NOT NULL,
        bank_name varchar(80) NOT NULL,
        bank_rfc varchar(13) NOT NULL,
        account_number varchar(18) NOT NULL,
        is_active tinyint(1) NOT NULL DEFAULT 1,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_acc_bank_account (fiscal_configuration_id, account_number),
        KEY idx_acc_bank_account_tenant (tenant_id),
        CONSTRAINT fk_acc_bank_account_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE,
        CONSTRAINT fk_acc_bank_account_fiscal FOREIGN KEY (fiscal_configuration_id) REFERENCES fiscal_configurations (id)
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS acc_receivable_payments (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        folio varchar(24) NOT NULL,
        bank_account_id varchar(36) NULL,
        complement_status varchar(12) NOT NULL DEFAULT 'pending',
        complement_message varchar(500) NULL,
        created_by varchar(36) NOT NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_acc_receivable_payment_folio (tenant_id, folio),
        CONSTRAINT fk_acc_receivable_payment_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE,
        CONSTRAINT fk_acc_receivable_payment_bank FOREIGN KEY (bank_account_id) REFERENCES acc_bank_accounts (id),
        CONSTRAINT fk_acc_receivable_payment_user FOREIGN KEY (created_by) REFERENCES users (id)
      ) ${OPTIONS}`);
    if (!(await queryRunner.hasColumn('inv_s_sales_order_payments', 'receivable_payment_id'))) {
      await queryRunner.query(`
        ALTER TABLE inv_s_sales_order_payments
          ADD COLUMN receivable_payment_id varchar(36) NULL,
          ADD KEY idx_so_payments_receivable (receivable_payment_id),
          ADD CONSTRAINT fk_so_payment_receivable FOREIGN KEY (receivable_payment_id) REFERENCES acc_receivable_payments (id) ON DELETE SET NULL`);
    }
    await queryRunner.query(
      `INSERT INTO rbac_permissions
         (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
       SELECT UUID(), base.entity_registry_id, base.module_id, ?, ?, 1, NOW(), NOW()
       FROM rbac_permissions base
       INNER JOIN modules m ON m.id = base.module_id AND m.code = 'accounting'
       WHERE base.action = 'Read'
         AND NOT EXISTS (
           SELECT 1 FROM (SELECT module_id, action FROM rbac_permissions) p
           WHERE p.module_id = base.module_id AND p.action = ?
         )`,
      [ACTION, 'Registrar pagos de clientes, cuentas de depósito y agentes de cobranza', ACTION],
    );
    // Quien ya veía Cobranza y pagos conserva todo; después se puede quitar por rol.
    await queryRunner.query(
      `INSERT INTO rbac_role_permissions (id, role_id, permission_id)
       SELECT UUID(), rp.role_id, target.id
       FROM rbac_role_permissions rp
       INNER JOIN rbac_permissions base ON base.id = rp.permission_id AND base.action = 'Read'
       INNER JOIN modules m ON m.id = base.module_id AND m.code = 'accounting'
       INNER JOIN rbac_permissions target ON target.module_id = base.module_id AND target.action = ?
       LEFT JOIN (SELECT role_id, permission_id FROM rbac_role_permissions) existing
         ON existing.role_id = rp.role_id AND existing.permission_id = target.id
       WHERE existing.role_id IS NULL`,
      [ACTION],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE rp FROM rbac_role_permissions rp
       INNER JOIN rbac_permissions p ON p.id = rp.permission_id
       INNER JOIN modules m ON m.id = p.module_id
       WHERE m.code = 'accounting' AND p.action = ?`,
      [ACTION],
    );
    await queryRunner.query(
      `DELETE p FROM rbac_permissions p INNER JOIN modules m ON m.id = p.module_id
       WHERE m.code = 'accounting' AND p.action = ?`,
      [ACTION],
    );
    await queryRunner.query('ALTER TABLE inv_s_sales_order_payments DROP FOREIGN KEY fk_so_payment_receivable, DROP COLUMN receivable_payment_id');
    await queryRunner.query('DROP TABLE IF EXISTS acc_receivable_payments');
    await queryRunner.query('DROP TABLE IF EXISTS acc_bank_accounts');
    await queryRunner.query('ALTER TABLE customers DROP FOREIGN KEY fk_customers_collection_agent, DROP COLUMN collection_agent_user_id');
  }
}
