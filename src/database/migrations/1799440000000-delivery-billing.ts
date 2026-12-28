import { MigrationInterface, QueryRunner } from 'typeorm';

const OPTIONS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci';
/** Única empresa que trabaja con estas etapas. Para las demás no cambia nada. */
const VERDULERIA = 'a9c67ebf-715f-4cec-9af5-ba233e9f8e05';

const ORDER_COLUMNS: Array<[string, string]> = [
  ['delivery_document', 'varchar(12) NULL'],
  ['delivery_payment', 'varchar(12) NULL'],
];
const SHIPPING_COLUMNS: Array<[string, string]> = [
  ['cash_started_at', 'timestamp NULL'],
  ['cash_closed_at', 'timestamp NULL'],
  ['cash_closed_by', 'varchar(36) NULL'],
  ['cash_expected', 'decimal(14,2) NULL'],
  ['cash_received', 'decimal(14,2) NULL'],
  ['cash_notes', 'text NULL'],
];

const MODULES = [
  {
    code: 'delivery_billing',
    name: 'Facturación de envíos',
    description: 'Factura, remisión o notificación de cada orden antes de que salga la unidad',
    entity: 'DeliveryBilling',
    actions: [
      ['ViewMenu', 'Ver Facturación de envíos en el menú'],
      ['Read', 'Consultar envíos y sus documentos'],
      ['Create', 'Generar facturas, remisiones y notificaciones'],
    ],
  },
  {
    code: 'driver_returns',
    name: 'Recepción de choferes',
    description: 'Caja recibe los documentos y el efectivo del chofer',
    entity: 'DriverReturn',
    actions: [
      ['ViewMenu', 'Ver Recepción de choferes en el menú'],
      ['Read', 'Consultar choferes por recibir y reportes'],
      ['Update', 'Recibir documentos y efectivo, y cerrar'],
    ],
  },
];

/** Facturación antes de salir, folios RE / CN / CR / N y recepción del chofer en Caja. */
export class DeliveryBilling1799440000000 implements MigrationInterface {
  name = 'DeliveryBilling1799440000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const [table, columns] of [
      ['inv_s_sales_orders', ORDER_COLUMNS],
      ['shippings', SHIPPING_COLUMNS],
    ] as const) {
      for (const [column, definition] of columns) {
        if (!(await queryRunner.hasColumn(table, column))) {
          await queryRunner.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
        }
      }
    }
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS order_document_series (
        tenant_id varchar(36) NOT NULL,
        kind varchar(2) NOT NULL,
        next_number int unsigned NOT NULL DEFAULT 1,
        updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (tenant_id, kind),
        CONSTRAINT fk_order_document_series_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS order_documents (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        sales_order_id varchar(36) NOT NULL,
        kind varchar(2) NOT NULL,
        number int unsigned NOT NULL,
        electronic_invoice_id varchar(36) NULL,
        collects_cash tinyint(1) NOT NULL DEFAULT 0,
        created_by varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        cancelled_at timestamp NULL,
        cancelled_by varchar(36) NULL,
        PRIMARY KEY (id),
        UNIQUE KEY uq_order_documents_number (tenant_id, kind, number, sales_order_id),
        KEY idx_order_documents_order (tenant_id, sales_order_id),
        KEY idx_order_documents_invoice (electronic_invoice_id),
        CONSTRAINT fk_order_document_tenant FOREIGN KEY (tenant_id) REFERENCES rbac_tenants (id) ON DELETE CASCADE,
        CONSTRAINT fk_order_document_order FOREIGN KEY (sales_order_id) REFERENCES inv_s_sales_orders (id) ON DELETE CASCADE
      ) ${OPTIONS}`);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS shipping_documents (
        id varchar(36) NOT NULL,
        tenant_id varchar(36) NOT NULL,
        shipping_id varchar(36) NOT NULL,
        sales_order_id varchar(36) NOT NULL,
        folio varchar(40) NOT NULL,
        kind varchar(2) NOT NULL,
        collects_cash tinyint(1) NOT NULL DEFAULT 0,
        amount_due decimal(14,2) NOT NULL DEFAULT 0,
        status varchar(10) NOT NULL DEFAULT 'pending',
        amount_expected decimal(14,2) NULL,
        amount_received decimal(14,2) NULL,
        notes varchar(300) NULL,
        checked_at timestamp NULL,
        checked_by varchar(36) NULL,
        payment_id varchar(36) NULL,
        created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_shipping_documents_order (shipping_id, sales_order_id),
        KEY idx_shipping_documents_tenant (tenant_id),
        CONSTRAINT fk_shipping_document_shipping FOREIGN KEY (shipping_id) REFERENCES shippings (id) ON DELETE CASCADE,
        CONSTRAINT fk_shipping_document_order FOREIGN KEY (sales_order_id) REFERENCES inv_s_sales_orders (id) ON DELETE CASCADE
      ) ${OPTIONS}`);

    for (const mod of MODULES) await this.seedModule(queryRunner, mod);

    await queryRunner.query(
      `UPDATE control_desk_settings
       SET fields = JSON_SET(fields, '$.billing_before_departure', CAST('true' AS JSON), '$.cash_return', CAST('true' AS JSON)), updated_at = NOW()
       WHERE tenant_id = ?`,
      [VERDULERIA],
    );
  }

  private async seedModule(queryRunner: QueryRunner, mod: (typeof MODULES)[number]): Promise<void> {
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, description, created_at)
       SELECT UUID(), ?, ?, ?, NOW() FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM (SELECT code FROM modules) m WHERE m.code = ?)`,
      [mod.name, mod.code, mod.description, mod.code],
    );
    await queryRunner.query(
      `INSERT INTO entity_registry (code, name)
       SELECT ?, ? FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM (SELECT code FROM entity_registry) e WHERE e.code = ?)`,
      [mod.entity, mod.name, mod.entity],
    );
    for (const [action, description] of mod.actions) {
      await queryRunner.query(
        `INSERT INTO rbac_permissions (id, entity_registry_id, module_id, action, description, is_system_permission, created_at, updated_at)
         SELECT UUID(), er.id, m.id, ?, ?, 1, NOW(), NOW()
         FROM entity_registry er JOIN modules m ON m.code = ?
         WHERE er.code = ? AND NOT EXISTS (
           SELECT 1 FROM (SELECT module_id, action FROM rbac_permissions) p WHERE p.module_id = m.id AND p.action = ?)`,
        [action, description, mod.code, mod.entity, action],
      );
    }
    // Módulo y permisos solo donde se usa la etapa.
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, 1, NOW() FROM rbac_tenants t JOIN modules m ON m.code = ?
       WHERE t.id = ? AND NOT EXISTS (
         SELECT 1 FROM (SELECT tenant_id, module_id FROM tenant_modules) tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [mod.code, VERDULERIA],
    );
    // Facturación también para Logística (solo ver); Caja recibe con Punto de Venta.
    const extra = mod.code === 'driver_returns' ? ['Punto de Venta', ['ViewMenu', 'Read', 'Update']] : ['Logística', ['ViewMenu', 'Read']];
    await queryRunner.query(
      `INSERT INTO rbac_role_permissions (id, role_id, permission_id, created_at)
       SELECT UUID(), r.id, p.id, NOW()
       FROM rbac_roles r
       JOIN modules m ON m.code = ?
       JOIN rbac_permissions p ON p.module_id = m.id
       WHERE r.tenant_id = ?
         AND (r.is_admin = 1 OR r.name IN ('Admin', 'Direccion') OR (r.name = ? AND p.action IN (?)))
         AND NOT EXISTS (
           SELECT 1 FROM (SELECT role_id, permission_id FROM rbac_role_permissions) rp WHERE rp.role_id = r.id AND rp.permission_id = p.id)`,
      [mod.code, VERDULERIA, extra[0], extra[1]],
    );
    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?`,
      [VERDULERIA],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE control_desk_settings SET fields = JSON_REMOVE(fields, '$.billing_before_departure', '$.cash_return')`,
    );
    for (const mod of MODULES) {
      await queryRunner.query(
        `DELETE rp FROM rbac_role_permissions rp JOIN rbac_permissions p ON p.id = rp.permission_id JOIN modules m ON m.id = p.module_id WHERE m.code = ?`,
        [mod.code],
      );
      await queryRunner.query(`DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?`, [mod.code]);
      await queryRunner.query(`DELETE p FROM rbac_permissions p JOIN modules m ON m.id = p.module_id WHERE m.code = ?`, [mod.code]);
      await queryRunner.query(`DELETE FROM modules WHERE code = ?`, [mod.code]);
      await queryRunner.query(`DELETE FROM entity_registry WHERE code = ?`, [mod.entity]);
    }
    await queryRunner.query(`DROP TABLE IF EXISTS shipping_documents`);
    await queryRunner.query(`DROP TABLE IF EXISTS order_documents`);
    await queryRunner.query(`DROP TABLE IF EXISTS order_document_series`);
    for (const [column] of SHIPPING_COLUMNS) await queryRunner.query(`ALTER TABLE shippings DROP COLUMN ${column}`);
    for (const [column] of ORDER_COLUMNS) await queryRunner.query(`ALTER TABLE inv_s_sales_orders DROP COLUMN ${column}`);
  }
}
