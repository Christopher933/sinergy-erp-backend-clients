"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomerOptionsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
const customer_options_util_1 = require("../utils/customer-options.util");
const clean = (value) => String(value ?? '').trim() || null;
let CustomerOptionsService = class CustomerOptionsService {
    dataSource;
    constructor(dataSource) {
        this.dataSource = dataSource;
    }
    async search(tenantId, search) {
        const byCustomer = (0, customer_options_util_1.customerSearchCondition)(search, 'c');
        const byRazon = (0, customer_options_util_1.razonSearchCondition)(search, 'c');
        if (!byCustomer || !byRazon)
            return { groups: [], customers: [] };
        const [groups, customers] = await Promise.all([
            this.dataSource.query(`SELECT MIN(TRIM(c.fiscal_razon_social)) AS razon, MIN(c.fiscal_rfc) AS rfc, COUNT(*) AS customers
           FROM customers c
          WHERE c.tenant_id = ?
            AND TRIM(c.fiscal_razon_social) IN (
              SELECT razon FROM (
                SELECT DISTINCT TRIM(c.fiscal_razon_social) AS razon FROM customers c
                 WHERE c.tenant_id = ? AND TRIM(COALESCE(c.fiscal_razon_social, '')) <> '' AND ${byRazon.sql}
              ) found
            )
          GROUP BY TRIM(c.fiscal_razon_social)
         HAVING COUNT(*) > 1
          ORDER BY customers DESC, razon
          LIMIT 8`, [tenantId, tenantId, ...byRazon.params]),
            this.dataSource.query(`SELECT c.id, c.name, c.lastname, c.company_name, c.fiscal_razon_social AS razon, c.fiscal_rfc AS rfc, c.phone
           FROM customers c
          WHERE c.tenant_id = ? AND ${byCustomer.sql}
          ORDER BY c.name, c.lastname, c.id
          LIMIT 30`, [tenantId, ...byCustomer.params]),
        ]);
        return {
            groups: groups.map((row) => ({ razon: row.razon, rfc: clean(row.rfc), customers: Number(row.customers) })),
            customers: customers.map((row) => ({
                id: Number(row.id),
                name: clean([row.name, row.lastname].filter(Boolean).join(' ')) ?? clean(row.company_name) ?? 'Sin nombre',
                razon: clean(row.razon),
                rfc: clean(row.rfc),
                phone: clean(row.phone),
            })),
        };
    }
};
exports.CustomerOptionsService = CustomerOptionsService;
exports.CustomerOptionsService = CustomerOptionsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], CustomerOptionsService);
//# sourceMappingURL=customer-options.service.js.map