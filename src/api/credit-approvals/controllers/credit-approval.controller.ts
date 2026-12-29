import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RequirePermissions } from '../../rbac/decorators/require-permissions.decorator';
import { PermissionGuard } from '../../rbac/guards/permission.guard';
import { ApproveCreditDto, RejectCreditDto } from '../dto/credit-approval.dto';
import { CreditHoldService } from '../services/credit-hold.service';

const READ = { entityType: 'Accounting', action: 'Read' };
const APPROVE = { entityType: 'Accounting', action: 'ApproveCredit' };

@ApiTags('Credit approvals')
@ApiBearerAuth()
@Controller('tenant/credit-approvals')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class CreditApprovalController {
  constructor(private readonly holds: CreditHoldService) {}

  @Get()
  @RequirePermissions(READ)
  @ApiOperation({ summary: 'Órdenes por autorizar, decisiones recientes y acuerdos vigentes' })
  list(@Req() req: any) {
    return this.holds.list(req.user.tenant_id);
  }

  @Get('count')
  @RequirePermissions(READ)
  count(@Req() req: any) {
    return this.holds.count(req.user.tenant_id);
  }

  @Post('orders/:orderId/approve')
  @HttpCode(200)
  @RequirePermissions(APPROVE)
  @ApiOperation({ summary: 'Autorizar una orden, sola o con un acuerdo de pago' })
  approve(@Param('orderId', ParseUUIDPipe) orderId: string, @Body() dto: ApproveCreditDto, @Req() req: any) {
    return this.holds.approve(req.user.tenant_id, req.user.id, orderId, dto);
  }

  @Post('orders/:orderId/reject')
  @HttpCode(204)
  @RequirePermissions(APPROVE)
  reject(@Param('orderId', ParseUUIDPipe) orderId: string, @Body() dto: RejectCreditDto, @Req() req: any) {
    return this.holds.reject(req.user.tenant_id, req.user.id, orderId, dto.note);
  }

  @Post('agreements/:id/cancel')
  @HttpCode(204)
  @RequirePermissions(APPROVE)
  cancelAgreement(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.holds.cancelAgreement(req.user.tenant_id, req.user.id, id);
  }
}
