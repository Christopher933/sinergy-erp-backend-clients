import { MigrationInterface, QueryRunner } from 'typeorm';

const CODE = 'pos_category_chips';
/** La Góndola de la Venecia: botones de categoría en el POS. */
const GONDOLA_TENANT_ID = '172792a7-9d86-4b8c-9014-ad6b92b30359';

/**
 * Categorías de La Góndola por tipo de bebida. Se revisan en orden: la primera regla que coincide gana
 * (por eso "Frappé Dirty Chai" cae en Frappés y "Latte de olla" en De olla antes que en Lattes).
 */
const GONDOLA_CATEGORIES: { name: string; patterns: string[] }[] = [
  { name: 'Frappés', patterns: ['frapp%', 'smoothie%'] },
  { name: 'De olla', patterns: ['%olla%'] },
  { name: 'Chai y matcha', patterns: ['%chai%', 'matcha%'] },
  { name: 'Americanos', patterns: ['americano%', 'descafeinado%', 'espresso%'] },
  { name: 'Lattes', patterns: ['latte%', 'capuccino%', 'cappuccino%', 'flat white%', 'cortado%', 'moka%', 'mexicano%'] },
  { name: 'Especiales', patterns: ['pistacho%', 'taro%', 'vietnamita%', 'chocolate%'] },
  { name: 'Tés y tónicos', patterns: ['té %', 'te %', 'tisana%', 'tónico%', 'tonico%'] },
  { name: 'Extras', patterns: ['extra%'] },
  { name: 'Tienda', patterns: ['bolsa%', 'taza%', 'bowl%', 'tara%'] },
];

/**
 * Submódulo "Botones de categoría" (hijo de Punto de venta): fila de categorías arriba del catálogo.
 * Prendido solo para La Góndola, que además se recategoriza por tipo de bebida; sus donas de prueba
 * se desactivan (no se borran: hay ventas con ellas) y las categorías viejas que quedan vacías se apagan.
 */
export class PosCategoryChips1799200000002 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `INSERT INTO modules (id, name, code, parent_module_id, description, category, sort_order, created_at)
       SELECT UUID(), 'Botones de categoría', ?, parent.id,
              'Fila de categorías arriba del catálogo del punto de venta', parent.category, 23, NOW()
       FROM modules parent
       WHERE parent.code = 'pos'
         AND NOT EXISTS (SELECT 1 FROM modules WHERE code = ?)`,
      [CODE, CODE],
    );
    await queryRunner.query(
      `INSERT INTO tenant_modules (id, tenant_id, module_id, is_enabled, created_at)
       SELECT UUID(), t.id, m.id, IF(t.id = ?, 1, 0), NOW()
       FROM rbac_tenants t
       JOIN modules m ON m.code = ?
       WHERE NOT EXISTS (SELECT 1 FROM tenant_modules tm WHERE tm.tenant_id = t.id AND tm.module_id = m.id)`,
      [GONDOLA_TENANT_ID, CODE],
    );

    // Orden de los botones (distinto del orden de las reglas).
    const buttonOrder = ['Americanos', 'Lattes', 'Chai y matcha', 'De olla', 'Especiales', 'Frappés', 'Tés y tónicos', 'Extras', 'Tienda'];

    // Donas y pan dulce de prueba: inactivos (no salen en el POS).
    await queryRunner.query(
      `UPDATE products p
       JOIN categories c ON c.id = p.category_id
       SET p.is_active = 0
       WHERE p.tenant_id = ? AND c.name IN ('Donas', 'Pan dulce')`,
      [GONDOLA_TENANT_ID],
    );

    let order = 1;
    for (const category of GONDOLA_CATEGORIES) {
      await queryRunner.query(
        `INSERT INTO categories (id, tenant_id, name, description, status, display_order, created_at, updated_at)
         SELECT UUID(), ?, ?, NULL, 'active', ?, NOW(), NOW()
         WHERE NOT EXISTS (SELECT 1 FROM categories WHERE tenant_id = ? AND name = ?)`,
        [GONDOLA_TENANT_ID, category.name, order, GONDOLA_TENANT_ID, category.name],
      );
      await queryRunner.query(
        `UPDATE categories SET status = 'active', display_order = ? WHERE tenant_id = ? AND name = ?`,
        [buttonOrder.indexOf(category.name) + 1 || order, GONDOLA_TENANT_ID, category.name],
      );
      order += 1;
    }

    // Reglas en orden inverso: la primera de la lista escribe al final y gana.
    for (const category of [...GONDOLA_CATEGORIES].reverse()) {
      const likes = category.patterns.map(() => 'LOWER(p.name) LIKE ?').join(' OR ');
      await queryRunner.query(
        `UPDATE products p
         JOIN categories c ON c.tenant_id = p.tenant_id AND c.name = ?
         SET p.category_id = c.id, p.subcategory_id = NULL
         WHERE p.tenant_id = ? AND p.is_active = 1 AND (${likes})`,
        [category.name, GONDOLA_TENANT_ID, ...category.patterns],
      );
    }

    // Categorías viejas sin productos activos: se apagan (no se borran).
    await queryRunner.query(
      `UPDATE categories c
       SET c.status = 'inactive'
       WHERE c.tenant_id = ?
         AND c.name NOT IN (${GONDOLA_CATEGORIES.map(() => '?').join(', ')})
         AND NOT EXISTS (SELECT 1 FROM products p WHERE p.category_id = c.id AND p.is_active = 1)`,
      [GONDOLA_TENANT_ID, ...GONDOLA_CATEGORIES.map((c) => c.name)],
    );

    await queryRunner.query(
      `UPDATE users SET permissions_version = COALESCE(permissions_version, 0) + 1 WHERE tenant_id = ?`,
      [GONDOLA_TENANT_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE tm FROM tenant_modules tm JOIN modules m ON m.id = tm.module_id WHERE m.code = ?`,
      [CODE],
    );
    await queryRunner.query(`DELETE FROM modules WHERE code = ?`, [CODE]);
  }
}
