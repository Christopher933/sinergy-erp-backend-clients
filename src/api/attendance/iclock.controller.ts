import { Body, Controller, Get, Header, HttpCode, Post, Query, Req } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';

/**
 * Receptor del protocolo ZKTeco ADMS (sin sesión). El reloj llama a /iclock/… sin el prefijo /api;
 * main.ts reescribe la ruta a /api/iclock/…. La seguridad es el número de serie registrado:
 * un reloj que no está dado de alta en una organización no guarda nada.
 */
@ApiExcludeController()
@Controller('iclock')
export class IclockController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('cdata')
  @Header('Content-Type', 'text/plain')
  options(@Query('SN') sn: string, @Req() req: any) {
    return this.attendance.admsOptions(sn, clientIp(req));
  }

  @Post('cdata')
  @HttpCode(200)
  @Header('Content-Type', 'text/plain')
  upload(@Query('SN') sn: string, @Query('table') table: string, @Body() body: unknown, @Req() req: any) {
    return this.attendance.admsUpload(sn, table ?? '', body, clientIp(req));
  }

  @Get('getrequest')
  @Header('Content-Type', 'text/plain')
  getRequest(@Query('SN') sn: string, @Query('INFO') info: string, @Req() req: any) {
    return this.attendance.admsGetRequest(sn, info, clientIp(req));
  }

  @Post('devicecmd')
  @HttpCode(200)
  @Header('Content-Type', 'text/plain')
  deviceCmd(@Query('SN') sn: string, @Req() req: any) {
    return this.attendance.admsPing(sn, clientIp(req));
  }

  @Get('ping')
  @Header('Content-Type', 'text/plain')
  ping(@Query('SN') sn: string, @Req() req: any) {
    return this.attendance.admsPing(sn, clientIp(req));
  }
}

function clientIp(req: any): string {
  const forwarded = String(req.headers?.['x-forwarded-for'] ?? '').split(',')[0].trim();
  return forwarded || req.ip || req.socket?.remoteAddress || '';
}
