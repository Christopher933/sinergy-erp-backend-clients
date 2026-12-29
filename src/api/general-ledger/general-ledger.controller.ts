import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import {
  AccountMovementsDto,
  CancelEntryDto,
  FilingDto,
  FiscalQueryDto,
  GenerateEntriesDto,
  PeriodDto,
  PostEntriesDto,
  QueryEntriesDto,
  RemoveFilingDto,
  RepeatEntryDto,
  SatFileDto,
  SaveAccountDto,
  SaveEntryDto,
  SaveExpensesDto,
  SettingsDto,
  StatementQueryDto,
  TaxProfileDto,
} from './dto/general-ledger.dto';
import { DEFAULT_RULES, RULE_GROUPINGS } from './general-ledger.constants';
import { LedgerClosingService } from './services/ledger-closing.service';
import { LedgerEntriesService } from './services/ledger-entries.service';
import { LedgerExpensesService } from './services/ledger-expenses.service';
import { LedgerReportsService } from './services/ledger-reports.service';
import { LedgerSetupService } from './services/ledger-setup.service';

const Can = (action: 'Read' | 'Create' | 'Post' | 'Configure') =>
  RequirePermissions({ entityType: 'general_ledger', action });

type XmlFile = { originalname: string; buffer: Buffer };
const XmlFiles = () => UseInterceptors(FilesInterceptor('files', 60, { limits: { fileSize: 1024 * 1024 } }));

@ApiTags('General ledger')
@Controller('tenant/general-ledger')
@UseGuards(JwtAuthGuard, PermissionGuard)
@ApiBearerAuth()
export class GeneralLedgerController {
  constructor(
    private readonly setup: LedgerSetupService,
    private readonly entries: LedgerEntriesService,
    private readonly reports: LedgerReportsService,
    private readonly closing: LedgerClosingService,
    private readonly expenses: LedgerExpensesService,
  ) {}

  @Get('fiscals')
  @Can('Read')
  @ApiOperation({ summary: 'Razones sociales que pueden llevar contabilidad' })
  fiscals(@Req() req: any) {
    return this.setup.listFiscals(req.user.tenant_id);
  }

  @Get('settings')
  @Can('Read')
  @ApiOperation({ summary: 'Configuración contable de la razón social; settings = null si no se ha iniciado' })
  async settings(@Req() req: any, @Query() query: FiscalQueryDto) {
    return {
      settings: await this.setup.getSettings(req.user.tenant_id, query.fiscal_configuration_id),
      default_rules: DEFAULT_RULES,
      groupings: RULE_GROUPINGS,
    };
  }

  @Post('settings')
  @Can('Configure')
  @ApiOperation({ summary: 'Iniciar la contabilidad: catálogo inicial y reglas' })
  start(@Req() req: any, @Body() dto: SettingsDto) {
    return this.setup.start(req.user.tenant_id, req.user.user_id, dto);
  }

  @Put('settings')
  @Can('Configure')
  updateSettings(@Req() req: any, @Body() dto: SettingsDto) {
    return this.setup.updateSettings(req.user.tenant_id, req.user.user_id, dto);
  }

  @Get('accounts')
  @Can('Read')
  accounts(@Req() req: any, @Query() query: FiscalQueryDto) {
    return this.setup.listAccounts(req.user.tenant_id, query.fiscal_configuration_id);
  }

  @Post('accounts')
  @Can('Configure')
  createAccount(@Req() req: any, @Body() dto: SaveAccountDto) {
    return this.setup.saveAccount(req.user.tenant_id, dto);
  }

  @Put('accounts/:id')
  @Can('Configure')
  updateAccount(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveAccountDto) {
    return this.setup.saveAccount(req.user.tenant_id, dto, id);
  }

  @Get('accounts/:id/movements')
  @Can('Read')
  movements(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Query() query: AccountMovementsDto) {
    return this.reports.accountMovements(req.user.tenant_id, id, query);
  }

  @Get('pending')
  @Can('Read')
  @ApiOperation({ summary: 'Documentos del mes sin póliza y los que necesitan atención' })
  pending(@Req() req: any, @Query() query: PeriodDto) {
    return this.entries.pending(req.user.tenant_id, query.fiscal_configuration_id, query.period);
  }

  @Get('entries')
  @Can('Read')
  list(@Req() req: any, @Query() query: QueryEntriesDto) {
    return this.entries.list(req.user.tenant_id, query);
  }

  @Get('entries/export/excel')
  @Can('Read')
  async exportEntries(@Req() req: any, @Query() query: PeriodDto, @Res() res: any): Promise<void> {
    sendExcel(res, await this.entries.exportExcel(req.user.tenant_id, query.fiscal_configuration_id, query.period));
  }

  @Post('entries/generate')
  @HttpCode(200)
  @Can('Create')
  @ApiOperation({ summary: 'Armar los borradores del mes desde la operación' })
  generate(@Req() req: any, @Body() dto: GenerateEntriesDto) {
    return this.entries.generate(req.user.tenant_id, req.user.user_id, dto);
  }

  @Post('entries/post')
  @HttpCode(200)
  @Can('Post')
  post(@Req() req: any, @Body() dto: PostEntriesDto) {
    return this.entries.post(req.user.tenant_id, req.user.user_id, dto);
  }

  @Post('entries/post-period')
  @HttpCode(200)
  @Can('Post')
  postPeriod(@Req() req: any, @Body() dto: PeriodDto) {
    return this.entries.postPeriod(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.period);
  }

  @Post('entries')
  @Can('Create')
  create(@Req() req: any, @Body() dto: SaveEntryDto) {
    return this.entries.save(req.user.tenant_id, req.user.user_id, dto);
  }

  @Get('entries/:id')
  @Can('Read')
  detail(@Req() req: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.entries.detail(req.user.tenant_id, id);
  }

  @Get('entries/:id/excel')
  @Can('Read')
  async exportEntry(
    @Req() req: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PeriodDto,
    @Res() res: any,
  ): Promise<void> {
    sendExcel(res, await this.entries.exportExcel(req.user.tenant_id, query.fiscal_configuration_id, query.period, id));
  }

  @Put('entries/:id')
  @Can('Create')
  update(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: SaveEntryDto) {
    return this.entries.save(req.user.tenant_id, req.user.user_id, dto, id);
  }

  @Post('entries/:id/cancel')
  @HttpCode(200)
  @Can('Post')
  cancel(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CancelEntryDto) {
    return this.entries.cancel(req.user.tenant_id, id, dto.reason);
  }

  @Delete('entries/:id')
  @HttpCode(204)
  @Can('Create')
  remove(@Req() req: any, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.entries.removeDraft(req.user.tenant_id, id);
  }

  @Post('periods/close')
  @HttpCode(204)
  @Can('Post')
  close(@Req() req: any, @Body() dto: PeriodDto): Promise<void> {
    return this.entries.closePeriod(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.period);
  }

  @Post('periods/reopen')
  @HttpCode(204)
  @Can('Post')
  reopen(@Req() req: any, @Body() dto: PeriodDto): Promise<void> {
    return this.entries.reopenPeriod(req.user.tenant_id, dto.fiscal_configuration_id, dto.period);
  }

  @Put('entries/:id/repeat')
  @Can('Create')
  @ApiOperation({ summary: 'Repetir la póliza cada mes como borrador, o dejar de repetirla' })
  repeat(@Req() req: any, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RepeatEntryDto) {
    return this.entries.setRepeat(req.user.tenant_id, id, dto.repeat);
  }

  @Post('expenses/preview')
  @Can('Create')
  @HttpCode(200)
  @XmlFiles()
  @ApiOperation({ summary: 'Leer los XML de gastos y proponer su cuenta. No guarda nada' })
  previewExpenses(@Req() req: any, @Body() dto: FiscalQueryDto, @UploadedFiles() files: XmlFile[]) {
    return this.expenses.preview(req.user.tenant_id, dto.fiscal_configuration_id, files ?? []);
  }

  @Post('expenses')
  @Can('Create')
  @XmlFiles()
  @ApiOperation({ summary: 'Crear un borrador por cada factura de gasto' })
  saveExpenses(@Req() req: any, @Body() dto: SaveExpensesDto, @UploadedFiles() files: XmlFile[]) {
    return this.expenses.save(
      req.user.tenant_id,
      req.user.user_id,
      dto.fiscal_configuration_id,
      files ?? [],
      dto.items,
    );
  }

  @Get('closing')
  @Can('Read')
  @ApiOperation({ summary: 'Cierre del mes: qué falta, impuestos estimados y fechas límite' })
  closingSummary(@Req() req: any, @Query() query: PeriodDto) {
    return this.closing.summary(req.user.tenant_id, query.fiscal_configuration_id, query.period);
  }

  @Get('closing/file')
  @Can('Read')
  @ApiOperation({ summary: 'Catálogo, balanza o pólizas en XML (ZIP), o declaración de proveedores en TXT' })
  async satFile(@Req() req: any, @Query() query: SatFileDto, @Res() res: any): Promise<void> {
    const file = await this.closing.file(req.user.tenant_id, query);
    res.setHeader('Content-Type', file.type);
    res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
    res.send(file.buffer);
  }

  @Put('closing/profile')
  @Can('Post')
  @ApiOperation({ summary: 'Datos del año que da el contador: coeficiente, pérdidas y saldo a favor' })
  saveProfile(@Req() req: any, @Body() dto: TaxProfileDto) {
    return this.closing.saveProfile(req.user.tenant_id, dto);
  }

  @Post('closing/filings')
  @Can('Post')
  @HttpCode(204)
  saveFiling(@Req() req: any, @Body() dto: FilingDto): Promise<void> {
    return this.closing.saveFiling(req.user.tenant_id, req.user.user_id, dto);
  }

  @Delete('closing/filings')
  @Can('Post')
  @HttpCode(204)
  removeFiling(@Req() req: any, @Query() dto: RemoveFilingDto): Promise<void> {
    return this.closing.removeFiling(req.user.tenant_id, dto.fiscal_configuration_id, dto.period, dto.kind);
  }

  @Post('closing/vat-entry')
  @Can('Create')
  @ApiOperation({ summary: 'Borrador que salda el IVA del mes' })
  vatEntry(@Req() req: any, @Body() dto: PeriodDto) {
    return this.closing.createVatEntry(req.user.tenant_id, req.user.user_id, dto.fiscal_configuration_id, dto.period);
  }

  @Get('trial-balance')
  @Can('Read')
  @ApiOperation({ summary: 'Balanza de comprobación' })
  trialBalance(@Req() req: any, @Query() query: AccountMovementsDto) {
    return this.reports.trialBalance(req.user.tenant_id, query);
  }

  @Get('trial-balance/export/excel')
  @Can('Read')
  async exportTrialBalance(@Req() req: any, @Query() query: AccountMovementsDto, @Res() res: any): Promise<void> {
    sendExcel(res, await this.reports.exportTrialBalance(req.user.tenant_id, query));
  }

  @Get('balance-sheet')
  @Can('Read')
  @ApiOperation({ summary: 'Balance general al cierre de to_month' })
  balanceSheet(@Req() req: any, @Query() query: AccountMovementsDto) {
    return this.reports.balanceSheet(req.user.tenant_id, query);
  }

  @Get('balance-sheet/export/excel')
  @Can('Read')
  async exportBalanceSheet(@Req() req: any, @Query() query: AccountMovementsDto, @Res() res: any): Promise<void> {
    sendExcel(res, await this.reports.exportBalanceSheet(req.user.tenant_id, query));
  }

  @Get('vat')
  @Can('Read')
  @ApiOperation({ summary: 'IVA cobrado menos IVA pagado por mes' })
  vat(@Req() req: any, @Query() query: StatementQueryDto) {
    return this.reports.vat(req.user.tenant_id, query);
  }

  @Get('income-statement')
  @Can('Read')
  incomeStatement(@Req() req: any, @Query() query: StatementQueryDto) {
    return this.reports.incomeStatement(req.user.tenant_id, query);
  }

  @Get('income-statement/export/excel')
  @Can('Read')
  async exportStatement(@Req() req: any, @Query() query: StatementQueryDto, @Res() res: any): Promise<void> {
    sendExcel(res, await this.reports.exportStatement(req.user.tenant_id, query));
  }
}

function sendExcel(res: any, file: { buffer: Buffer; filename: string }): void {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  res.send(file.buffer);
}
