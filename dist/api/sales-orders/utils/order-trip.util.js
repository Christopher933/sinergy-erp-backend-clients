"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openTripBlock = openTripBlock;
exports.removeFromOpenTrips = removeFromOpenTrips;
const common_1 = require("@nestjs/common");
function openTrips(manager, tenantId, orderId) {
    return manager.query(`SELECT DISTINCT sh.id, sh.folio, sh.status, sh.carta_porte_uuid, sh.carta_porte_environment
       FROM shipping_stops st JOIN shippings sh ON sh.id = st.shipping_id
      WHERE st.tenant_id = ? AND st.sales_order_id = ? AND sh.status IN ('Creado', 'En Ruta')`, [tenantId, orderId]);
}
async function openTripBlock(manager, tenantId, orderId, orderFolio) {
    for (const trip of await openTrips(manager, tenantId, orderId)) {
        const name = trip.folio ?? 'un viaje';
        if (trip.status === 'En Ruta')
            return `${orderFolio} ya va en ruta en ${name}. Quítala del viaje antes de cancelarla.`;
        if (trip.carta_porte_uuid && trip.carta_porte_environment !== 'demo') {
            return `${name} ya tiene carta porte timbrada con ${orderFolio}. Cancela primero la carta porte.`;
        }
    }
    return null;
}
async function removeFromOpenTrips(manager, tenantId, orderId, orderFolio) {
    const block = await openTripBlock(manager, tenantId, orderId, orderFolio);
    if (block)
        throw new common_1.BadRequestException(block);
    for (const trip of await openTrips(manager, tenantId, orderId)) {
        await manager.query(`DELETE FROM shipping_stops WHERE tenant_id = ? AND shipping_id = ? AND sales_order_id = ?`, [
            tenantId,
            trip.id,
            orderId,
        ]);
        await manager.query(`DELETE FROM shipping_documents WHERE shipping_id = ? AND sales_order_id = ? AND status = 'pending'`, [
            trip.id,
            orderId,
        ]);
        const stops = await manager.query(`SELECT id FROM shipping_stops WHERE shipping_id = ? ORDER BY stop_sequence`, [trip.id]);
        for (const [index, stop] of stops.entries()) {
            await manager.query(`UPDATE shipping_stops SET stop_sequence = ? WHERE id = ?`, [index + 1, stop.id]);
        }
    }
    await manager.query(`DELETE FROM planner_placements WHERE tenant_id = ? AND sales_order_id = ?`, [tenantId, orderId]);
}
//# sourceMappingURL=order-trip.util.js.map