"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackgroundProcessesModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const background_process_log_entity_1 = require("../../entities/background-processes/background-process-log.entity");
const background_process_log_service_1 = require("./background-process-log.service");
const background_processes_controller_1 = require("./background-processes.controller");
let BackgroundProcessesModule = class BackgroundProcessesModule {
};
exports.BackgroundProcessesModule = BackgroundProcessesModule;
exports.BackgroundProcessesModule = BackgroundProcessesModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([background_process_log_entity_1.BackgroundProcessLog])],
        controllers: [background_processes_controller_1.BackgroundProcessesController],
        providers: [background_process_log_service_1.BackgroundProcessLogService],
        exports: [background_process_log_service_1.BackgroundProcessLogService],
    })
], BackgroundProcessesModule);
//# sourceMappingURL=background-processes.module.js.map