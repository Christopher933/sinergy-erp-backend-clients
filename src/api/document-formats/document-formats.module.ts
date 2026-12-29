import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { S3Service } from '../../common/services/s3.service';
import { DocumentFormat } from '../../entities/document-formats/document-format.entity';
import { SalesOrderPdfService } from '../sales-orders/services/sales-order-pdf.service';
import { RBACModule } from '../rbac/rbac.module';
import { DocumentFormatsController } from './document-formats.controller';
import { DocumentFormatsService } from './document-formats.service';

@Module({
  imports: [TypeOrmModule.forFeature([DocumentFormat]), RBACModule],
  controllers: [DocumentFormatsController],
  providers: [DocumentFormatsService, SalesOrderPdfService, S3Service],
  exports: [DocumentFormatsService],
})
export class DocumentFormatsModule {}
