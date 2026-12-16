import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { AiSettingsService } from './services/ai-settings.service';
import { AiClientService } from './services/ai-client.service';
import { DriverLicenseReaderService } from './services/driver-license-reader.service';
import { UpdateAiSettingsDto } from './dto/update-ai-settings.dto';
import { SalesOrderAssistantLearnDto, SalesOrderAssistantTurnDto } from './dto/sales-order-assistant.dto';
import { AssistantDraftLine, AssistantHistoryItem, SalesOrderAssistantService } from './services/sales-order-assistant.service';

/** Inteligencia artificial por organización: configuración (proveedor y llave) y funciones. */
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('tenant/ai')
@ApiTags('AI')
@ApiBearerAuth()
export class AiController {
  constructor(
    private readonly settings: AiSettingsService,
    private readonly client: AiClientService,
    private readonly driverLicense: DriverLicenseReaderService,
    private readonly orderAssistant: SalesOrderAssistantService,
  ) {}

  @Get('settings')
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Configuración de IA (proveedor, modelo, últimos 4 de la llave)' })
  getSettings(@Req() req) {
    return this.settings.get(this.tenantId(req));
  }

  @Put('settings')
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Guardar proveedor, modelo y llave de IA (la llave se cifra)' })
  updateSettings(@Body() dto: UpdateAiSettingsDto, @Req() req) {
    return this.settings.update(this.tenantId(req), req.user?.id ?? req.user?.user_id ?? null, dto);
  }

  @Delete('settings')
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Quitar la IA de la organización' })
  removeSettings(@Req() req) {
    return this.settings.remove(this.tenantId(req));
  }

  @Post('settings/test')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Probar la llave y el modelo de IA' })
  test(@Req() req) {
    return this.client.testConnection(this.tenantId(req));
  }

  @Post('driver-license/read')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'Shipping', action: 'Read' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 6 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @ApiOperation({ summary: 'Leer la foto de la licencia del chofer con la IA de la organización' })
  readDriverLicense(@UploadedFile() file: Express.Multer.File, @Req() req) {
    return this.driverLicense.read(this.tenantId(req), file);
  }

  @Post('sales-order/turn')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'sales_orders', action: 'Create' })
  @UseInterceptors(FilesInterceptor('files', 6, { limits: { fileSize: 11 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Crear orden con IA: un mensaje del chat (texto + fotos, PDF o Excel) → renglones con su producto' })
  salesOrderTurn(@Body() dto: SalesOrderAssistantTurnDto, @UploadedFiles() files: Express.Multer.File[], @Req() req) {
    return this.orderAssistant.turn(
      this.tenantId(req),
      {
        message: dto.message ?? '',
        history: parseJsonArray<AssistantHistoryItem>(dto.history),
        lines: parseJsonArray<AssistantDraftLine>(dto.lines),
        customer_id: dto.customer_id?.trim() || null,
        billing_branch_id: dto.billing_branch_id?.trim() || null,
      },
      files ?? [],
    );
  }

  @Get('sales-order/products')
  @RequirePermissions({ entityType: 'sales_orders', action: 'Create' })
  @ApiOperation({ summary: 'Crear orden con IA: buscar un producto a mano' })
  salesOrderProducts(@Query('search') search: string, @Query('billing_branch_id') branchId: string, @Req() req) {
    return this.orderAssistant.searchProducts(this.tenantId(req), search, branchId?.trim() || null);
  }

  @Post('sales-order/learn')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'sales_orders', action: 'Create' })
  @ApiOperation({ summary: 'Crear orden con IA: recordar qué producto es cada referencia del cliente' })
  salesOrderLearn(@Body() dto: SalesOrderAssistantLearnDto, @Req() req) {
    return this.orderAssistant.learn(this.tenantId(req), dto.customer_id?.trim() || null, dto.items ?? []);
  }

  private tenantId(req): string {
    return req.user.tenant_id ?? req.user.tenantId;
  }
}

function parseJsonArray<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}
