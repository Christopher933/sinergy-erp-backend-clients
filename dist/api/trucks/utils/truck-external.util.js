"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isExternalTruck = isExternalTruck;
function isExternalTruck(truck) {
    return !!truck && (truck.is_external === true || truck.is_external === 1);
}
//# sourceMappingURL=truck-external.util.js.map