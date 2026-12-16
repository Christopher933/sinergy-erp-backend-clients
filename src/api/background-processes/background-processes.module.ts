import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BackgroundProcessLog } from '../../entities/background-processes/background-process-log.entity';
import { BackgroundProcessLogService } from './background-process-log.service';
import { BackgroundProcessesController } from './background-processes.controller';

/** Bitácora y pantalla de los procesos que el sistema corre solo. */
@Module({
  imports: [TypeOrmModule.forFeature([BackgroundProcessLog])],
  controllers: [BackgroundProcessesController],
  providers: [BackgroundProcessLogService],
  exports: [BackgroundProcessLogService],
})
export class BackgroundProcessesModule {}
