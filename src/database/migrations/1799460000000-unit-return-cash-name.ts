import { MigrationInterface, QueryRunner } from 'typeorm';

/** La recepción en Caja es un paso de Retorno de unidad: mismo nombre en permisos y módulos. */
export class UnitReturnCashName1799460000000 implements MigrationInterface {
  name = 'UnitReturnCashName1799460000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await this.rename(queryRunner, 'Retorno de unidad · Caja', 'Ver Retorno de unidad en el menú');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await this.rename(queryRunner, 'Recepción de choferes', 'Ver Recepción de choferes en el menú');
  }

  private async rename(queryRunner: QueryRunner, name: string, menu: string): Promise<void> {
    await queryRunner.query(`UPDATE modules SET name = ? WHERE code = 'driver_returns'`, [name]);
    await queryRunner.query(`UPDATE entity_registry SET name = ? WHERE code = 'DriverReturn'`, [name]);
    await queryRunner.query(
      `UPDATE rbac_permissions p JOIN modules m ON m.id = p.module_id SET p.description = ? WHERE m.code = 'driver_returns' AND p.action = 'ViewMenu'`,
      [menu],
    );
  }
}
