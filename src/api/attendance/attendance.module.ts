import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttendanceDevice } from '../../entities/attendance/attendance-device.entity';
import { AttendancePunch } from '../../entities/attendance/attendance-punch.entity';
import { Employee } from '../../entities/employees/employee.entity';
import { RBACModule } from '../rbac/rbac.module';
import { AttendanceService } from './attendance.service';
import { AttendanceController } from './attendance.controller';
import { IclockController } from './iclock.controller';

/** Checador ZKTeco (ADMS): recepción de checadas y consulta por empleado. */
@Module({
  imports: [TypeOrmModule.forFeature([AttendanceDevice, AttendancePunch, Employee]), RBACModule],
  controllers: [IclockController, AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
