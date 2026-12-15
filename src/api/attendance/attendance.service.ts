import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AttendanceDevice } from '../../entities/attendance/attendance-device.entity';
import { AttendancePunch } from '../../entities/attendance/attendance-punch.entity';
import { Employee } from '../../entities/employees/employee.entity';
import {
  bodyToText,
  buildOptionsResponse,
  countLines,
  normalizePin,
  parseAttLog,
  parseInfo,
} from './adms-protocol.util';
import { DEFAULT_ATTENDANCE_TIMEZONE, deviceOffset } from './attendance-timezone.util';
import { CreateAttendanceDeviceDto, UpdateAttendanceDeviceDto } from './dto/attendance-device.dto';
import { QueryAttendanceDto } from './dto/query-attendance.dto';

/** Respuesta al reloj cuando su número de serie no está registrado: no confirma, el reloj reintenta. */
export const ADMS_UNREGISTERED = 'ERROR: device not registered';

@Injectable()
export class AttendanceService {
  private readonly logger = new Logger(AttendanceService.name);
  /** Última vez que se pidió a cada reloj recargar opciones (evita repetir la orden). */
  private readonly reloadRequestedAt = new Map<string, number>();
  private reloadSeq = 0;

  constructor(
    @InjectRepository(AttendanceDevice) private readonly devices: Repository<AttendanceDevice>,
    @InjectRepository(AttendancePunch) private readonly punches: Repository<AttendancePunch>,
    @InjectRepository(Employee) private readonly employees: Repository<Employee>,
    private readonly dataSource: DataSource,
  ) {}

  // --------------------------------------------------------------------------
  // Protocolo ADMS (reloj → ERP, sin sesión)
  // --------------------------------------------------------------------------

  async admsOptions(sn: string, ip: string): Promise<string> {
    const device = await this.touchDevice(sn, ip);
    if (!device) this.logger.warn(`Reloj sin registrar intentó conectarse: SN=${sn} IP=${ip}`);
    const offset = deviceOffset(device);
    if (device && device.timezone_offset !== offset) {
      await this.devices.update(device.id, { timezone_offset: offset });
    }
    if (device) this.reloadRequestedAt.delete(device.id);
    return buildOptionsResponse(String(sn ?? '').trim(), offset);
  }

  async admsUpload(sn: string, table: string, body: unknown, ip: string): Promise<string> {
    const device = await this.touchDevice(sn, ip);
    if (!device) {
      this.logger.warn(`Checadas rechazadas de reloj sin registrar: SN=${sn} tabla=${table}`);
      return ADMS_UNREGISTERED;
    }
    const text = bodyToText(body);
    if (String(table).toUpperCase() !== 'ATTLOG') {
      return `OK: ${countLines(text)}`;
    }
    const lines = parseAttLog(text);
    if (!lines.length) return 'OK: 0';

    const pinMap = await this.employeePinMap(device.tenant_id);
    const rows = lines.map((l) => ({
      tenant_id: device.tenant_id,
      device_id: device.id,
      employee_id: pinMap.get(normalizePin(l.pin)) ?? null,
      device_pin: l.pin,
      punched_at: l.punchedAt,
      punch_date: l.punchDate,
      punch_state: l.state,
      verify_type: l.verify,
      raw_line: l.raw,
    }));
    for (let i = 0; i < rows.length; i += 200) {
      await this.punches
        .createQueryBuilder()
        .insert()
        .into(AttendancePunch)
        .values(rows.slice(i, i + 200))
        .orIgnore()
        .execute();
    }
    return `OK: ${lines.length}`;
  }

  async admsGetRequest(sn: string, info: string | undefined, ip: string): Promise<string> {
    const device = await this.touchDevice(sn, ip, parseInfo(info));
    if (!device) return ADMS_UNREGISTERED;
    // Cambió la zona o entró/salió el horario de verano: el reloj recarga opciones y ajusta su hora.
    if (deviceOffset(device) !== device.timezone_offset) {
      const last = this.reloadRequestedAt.get(device.id) ?? 0;
      if (Date.now() - last > 10 * 60 * 1000) {
        this.reloadRequestedAt.set(device.id, Date.now());
        this.reloadSeq = (this.reloadSeq % 9000) + 1;
        return `C:${this.reloadSeq}:CHECK`;
      }
    }
    return 'OK';
  }

  async admsPing(sn: string, ip: string): Promise<string> {
    await this.touchDevice(sn, ip);
    return 'OK';
  }

  private async touchDevice(
    sn: string,
    ip: string,
    info?: Record<string, string> | null,
  ): Promise<AttendanceDevice | null> {
    const serial = String(sn ?? '').trim();
    if (!serial) return null;
    const device = await this.devices.findOne({ where: { serial_number: serial, is_active: true } });
    if (!device) return null;
    const patch: Partial<AttendanceDevice> = {
      last_seen_at: nowSql(),
      last_ip: ip.slice(0, 64),
    };
    if (info) patch.device_info = info;
    await this.devices.update(device.id, patch);
    return device;
  }

  private async employeePinMap(tenantId: string): Promise<Map<string, string>> {
    const rows = await this.employees
      .createQueryBuilder('e')
      .select(['e.id', 'e.employee_code'])
      .where('e.tenant_id = :tenantId', { tenantId })
      .andWhere("e.employee_code IS NOT NULL AND e.employee_code <> ''")
      .getMany();
    const map = new Map<string, string>();
    for (const e of rows) map.set(normalizePin(e.employee_code), e.id);
    return map;
  }

  // --------------------------------------------------------------------------
  // Relojes (organización)
  // --------------------------------------------------------------------------

  async listDevices(tenantId: string) {
    const devices = await this.devices.find({ where: { tenant_id: tenantId }, order: { name: 'ASC' } });
    if (!devices.length) return [];
    const counts: { device_id: string; total: string; last_punch: string | null }[] =
      await this.dataSource.query(
        `SELECT device_id, COUNT(*) AS total, MAX(punched_at) AS last_punch
           FROM attendance_punches WHERE tenant_id = ? GROUP BY device_id`,
        [tenantId],
      );
    const byId = new Map(counts.map((c) => [c.device_id, c]));
    const now = Date.now();
    return devices.map((d) => {
      // last_seen_at se escribe con el reloj de este servidor (nowSql), así que se compara igual.
      // El driver puede devolver Date o texto según la columna; se aceptan ambos.
      const raw = d.last_seen_at as unknown;
      const seen =
        raw instanceof Date
          ? raw.getTime()
          : raw
            ? new Date(String(raw).replace(' ', 'T')).getTime()
            : NaN;
      return {
        ...d,
        total_punches: Number(byId.get(d.id)?.total ?? 0),
        last_punch_at: byId.get(d.id)?.last_punch ?? null,
        seconds_since_seen: Number.isFinite(seen) ? Math.max(0, Math.round((now - seen) / 1000)) : null,
      };
    });
  }

  async createDevice(tenantId: string, dto: CreateAttendanceDeviceDto) {
    const serial = dto.serial_number.trim().toUpperCase();
    const existing = await this.devices.findOne({ where: { serial_number: serial } });
    if (existing) {
      throw new ConflictException(
        existing.tenant_id === tenantId
          ? 'Ese reloj ya está registrado.'
          : 'Ese número de serie ya está registrado en otra empresa.',
      );
    }
    const device = this.devices.create({
      tenant_id: tenantId,
      serial_number: serial,
      name: dto.name.trim(),
      location: dto.location?.trim() || null,
      timezone: dto.timezone ?? DEFAULT_ATTENDANCE_TIMEZONE,
      is_active: true,
    });
    return this.devices.save(device);
  }

  async updateDevice(tenantId: string, id: string, dto: UpdateAttendanceDeviceDto) {
    const device = await this.getDevice(tenantId, id);
    if (dto.name !== undefined) device.name = dto.name.trim();
    if (dto.location !== undefined) device.location = dto.location?.trim() || null;
    if (dto.timezone !== undefined) device.timezone = dto.timezone;
    if (dto.is_active !== undefined) device.is_active = dto.is_active;
    return this.devices.save(device);
  }

  async deleteDevice(tenantId: string, id: string) {
    const device = await this.getDevice(tenantId, id);
    const used = await this.punches.count({ where: { device_id: device.id } });
    if (used > 0) {
      throw new BadRequestException('El reloj ya tiene checadas; desactívalo en lugar de eliminarlo.');
    }
    await this.devices.delete(device.id);
    return { success: true };
  }

  private async getDevice(tenantId: string, id: string) {
    const device = await this.devices.findOne({ where: { id, tenant_id: tenantId } });
    if (!device) throw new NotFoundException('Reloj no encontrado');
    return device;
  }

  // --------------------------------------------------------------------------
  // Checadas por empleado y día
  // --------------------------------------------------------------------------

  /** Liga checadas sin empleado cuando ya existe un empleado con ese número (p. ej. se capturó después). */
  async relinkPunches(tenantId: string): Promise<void> {
    await this.dataSource.query(
      `UPDATE attendance_punches p
         JOIN employees e
           ON e.tenant_id = p.tenant_id
          AND e.employee_code IS NOT NULL AND e.employee_code <> ''
          AND UPPER(TRIM(LEADING '0' FROM TRIM(e.employee_code))) = UPPER(TRIM(LEADING '0' FROM TRIM(p.device_pin)))
          SET p.employee_id = e.id
        WHERE p.tenant_id = ? AND p.employee_id IS NULL`,
      [tenantId],
    );
  }

  async daily(tenantId: string, query: QueryAttendanceDto, ownEmployeeId?: string) {
    await this.relinkPunches(tenantId);
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const today = todaySql();
    const from = query.from ?? today;
    const to = query.to ?? today;

    const where: string[] = ['p.tenant_id = ?', 'p.punch_date BETWEEN ? AND ?'];
    const params: unknown[] = [tenantId, from, to];
    const employeeId = ownEmployeeId ?? query.employee_id;
    if (employeeId) {
      where.push('p.employee_id = ?');
      params.push(employeeId);
    }
    if (query.device_id) {
      where.push('p.device_id = ?');
      params.push(query.device_id);
    }
    if (query.unlinked) where.push('p.employee_id IS NULL');
    if (query.search?.trim()) {
      const like = `%${query.search.trim()}%`;
      where.push(
        `(CONCAT_WS(' ', u.first_name, u.last_name) LIKE ? OR p.device_pin LIKE ? OR e.employee_code LIKE ?)`,
      );
      params.push(like, like, like);
    }
    const whereSql = where.join(' AND ');
    const from_sql = `FROM attendance_punches p
      LEFT JOIN employees e ON e.id = p.employee_id
      LEFT JOIN users u ON u.id = e.user_id
      LEFT JOIN attendance_devices d ON d.id = p.device_id`;
    const groupKey = `p.punch_date, COALESCE(p.employee_id, CONCAT('pin:', p.device_pin))`;

    const rows = await this.dataSource.query(
      `SELECT p.punch_date AS punch_date,
              MAX(p.employee_id) AS employee_id,
              MAX(p.device_pin) AS device_pin,
              MAX(e.employee_code) AS employee_code,
              MAX(u.first_name) AS first_name,
              MAX(u.last_name) AS last_name,
              MIN(p.punched_at) AS first_punch,
              MAX(p.punched_at) AS last_punch,
              COUNT(*) AS punch_count,
              GROUP_CONCAT(DATE_FORMAT(p.punched_at, '%H:%i') ORDER BY p.punched_at SEPARATOR ',') AS times,
              GROUP_CONCAT(DISTINCT d.name ORDER BY d.name SEPARATOR ', ') AS devices
         ${from_sql}
        WHERE ${whereSql}
        GROUP BY ${groupKey}
        ORDER BY p.punch_date DESC, first_punch ASC
        LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit],
    );
    const [{ total }] = await this.dataSource.query(
      `SELECT COUNT(*) AS total FROM (SELECT 1 ${from_sql} WHERE ${whereSql} GROUP BY ${groupKey}) x`,
      params,
    );
    const [stats] = await this.dataSource.query(
      `SELECT COUNT(*) AS punches,
              COUNT(DISTINCT p.employee_id) AS employees,
              SUM(p.employee_id IS NULL) AS unlinked,
              COUNT(DISTINCT p.punch_date) AS days
         ${from_sql}
        WHERE ${whereSql}`,
      params,
    );

    return {
      data: rows.map((r: any) => ({
        punch_date: r.punch_date,
        employee_id: r.employee_id,
        employee_code: r.employee_code,
        employee_name: r.employee_id
          ? [r.first_name, r.last_name].filter(Boolean).join(' ').trim() || null
          : null,
        device_pin: r.device_pin,
        first_punch: r.first_punch,
        last_punch: r.last_punch,
        punch_count: Number(r.punch_count),
        times: r.times ? String(r.times).split(',') : [],
        devices: r.devices,
      })),
      total: Number(total),
      page,
      limit,
      stats: {
        punches: Number(stats?.punches ?? 0),
        employees: Number(stats?.employees ?? 0),
        unlinked: Number(stats?.unlinked ?? 0),
        days: Number(stats?.days ?? 0),
      },
      range: { from, to },
    };
  }
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function nowSql() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function todaySql() {
  return nowSql().slice(0, 10);
}
