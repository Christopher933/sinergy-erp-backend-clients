import type { LedgerTaxDetail } from '../../../entities/general-ledger/ledger-entry-document.entity';
import { periodsToGenerate } from '../services/ledger-automation.service';
import { BASE_CHART } from '../general-ledger.constants';
import { buildDiot, DIOT_FIELDS, diotText } from './diot.util';
import type { TrialBalanceRow } from './ledger-balances.util';
import { moveMonthName, paidTaxDetail, sameDay } from './ledger-postings.util';
import { parseReceivedCfdi } from './received-cfdi.util';
import { SAT_ACCOUNT_CODES } from './sat-account-codes';
import { catalogXml, invalidSatAccounts, SatAccount, satFileName, trialBalanceXml } from './sat-files.util';
import { dueDate, estimateIncomeTax, estimateVat } from './tax-estimate.util';

const detail = (data: Partial<LedgerTaxDetail>): LedgerTaxDetail => ({
  operation: '85',
  foreign: false,
  base_16: 0,
  base_8: 0,
  base_0: 0,
  exempt: 0,
  vat_16: 0,
  vat_8: 0,
  vat_withheld: 0,
  ...data,
});

const cfdi = (options: { type?: string; currency?: string; withheld?: boolean; exempt?: boolean } = {}) => `<?xml version="1.0"?>
<cfdi:Comprobante xmlns:cfdi="http://www.sat.gob.mx/cfd/4" Version="4.0" Serie="A" Folio="12" Fecha="2026-11-05T10:00:00"
  SubTotal="1000.00" Total="${options.withheld ? '953.33' : options.exempt ? '1000.00' : '1160.00'}" Moneda="${options.currency ?? 'MXN'}"
  ${options.currency ? 'TipoCambio="20"' : ''} MetodoPago="PUE" TipoDeComprobante="${options.type ?? 'I'}">
  <cfdi:Emisor Rfc="AAA010101AAA" Nombre="PÉREZ &amp; HIJOS" RegimenFiscal="${options.withheld ? '612' : '601'}"/>
  <cfdi:Receptor Rfc="BBB010101BBB" Nombre="YO"/>
  <cfdi:Conceptos><cfdi:Concepto Descripcion="Asesoría" Importe="1000.00"><cfdi:Impuestos><cfdi:Traslados>
    ${
      options.exempt
        ? '<cfdi:Traslado Base="1000.00" Impuesto="002" TipoFactor="Exento"/>'
        : '<cfdi:Traslado Base="1000.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="160.00"/>'
    }</cfdi:Traslados>
    ${options.withheld ? '<cfdi:Retenciones><cfdi:Retencion Base="1000.00" Impuesto="001" TipoFactor="Tasa" TasaOCuota="0.100000" Importe="100.00"/><cfdi:Retencion Base="1000.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.106667" Importe="106.67"/></cfdi:Retenciones>' : ''}
  </cfdi:Impuestos></cfdi:Concepto></cfdi:Conceptos>
  <cfdi:Impuestos TotalImpuestosTrasladados="160.00">
    ${options.withheld ? '<cfdi:Retenciones><cfdi:Retencion Impuesto="001" Importe="100.00"/><cfdi:Retencion Impuesto="002" Importe="106.67"/></cfdi:Retenciones>' : ''}
    <cfdi:Traslados><cfdi:Traslado Base="1000.00" Impuesto="002" TipoFactor="Tasa" TasaOCuota="0.160000" Importe="160.00"/></cfdi:Traslados>
  </cfdi:Impuestos>
  <cfdi:Complemento><tfd:TimbreFiscalDigital xmlns:tfd="x" UUID="abcdef00-0000-4000-8000-000000000001"/></cfdi:Complemento>
</cfdi:Comprobante>`;

describe('XML de contabilidad electrónica', () => {
  const account = (id: string, parent: string | null, code: string, sat: string | null, name = 'Bancos'): SatAccount => ({
    id,
    parent_id: parent,
    code,
    name,
    nature: 'debit',
    sat_code: sat,
  });
  const accounts = [
    account('1', null, '102', '102'),
    account('2', '1', '102-001', '102.01', 'Banco "A" & B'),
    account('3', '2', '102-001-0001', null),
  ];
  const scope = { rfc: 'AAA010101AAA', period: '2026-03' };

  it('conoce los códigos agrupadores y todo el catálogo inicial es válido', () => {
    expect(SAT_ACCOUNT_CODES.size).toBe(1080);
    expect(BASE_CHART.filter((row) => !SAT_ACCOUNT_CODES.has(row.sat))).toEqual([]);
  });

  it('reporta dos niveles, con la cuenta que agrupa y los textos escapados', () => {
    const xml = catalogXml(scope, accounts);
    expect(xml).toContain('Mes="03" Anio="2026"');
    expect(xml).toContain('Desc="Banco &quot;A&quot; &amp; B" SubCtaDe="102" Nivel="2" Natur="D"');
    expect(xml).not.toContain('102-001-0001');
    expect(satFileName(scope, 'CT')).toBe('AAA010101AAA202603CT');
  });

  it('solo exige código agrupador a las cuentas que se reportan', () => {
    expect(invalidSatAccounts(accounts)).toEqual([]);
    expect(invalidSatAccounts([account('1', null, '102', '102.99')])).toHaveLength(1);
  });

  it('la balanza omite subcuentas de tercer nivel y renglones calculados', () => {
    const row = (data: Partial<TrialBalanceRow>) =>
      ({ account_id: '1', code: '102', level: 0, opening: 10, debit: 5.5, credit: 20, closing: -4.5, ...data }) as TrialBalanceRow;
    const xml = trialBalanceXml(scope, [row({}), row({ code: 'X', level: 2 }), row({ code: 'Y', account_id: null })]);
    expect(xml).toContain('NumCta="102" SaldoIni="10.00" Debe="5.50" Haber="20.00" SaldoFin="-4.50"');
    expect(xml).not.toContain('NumCta="X"');
    expect(xml).not.toContain('NumCta="Y"');
  });
});

describe('DIOT', () => {
  const document = (rfc: string | null, data: Partial<LedgerTaxDetail>) => ({ rfc, name: 'P', folio: 'F1', tax_detail: detail(data) });

  it('suma por proveedor y tipo de operación, en pesos enteros y 54 campos', () => {
    const diot = buildDiot([
      document('AAA010101AAA', { operation: '02', base_16: 100.4, vat_16: 16.06, base_0: 50 }),
      document('aaa010101aaa', { operation: '02', base_16: 100.4, vat_16: 16.06 }),
      document('AAA010101AAA', { operation: '06', base_8: 100, vat_8: 8, vat_withheld: 5 }),
    ]);
    const lines = diotText(diot).split('\r\n');
    expect(lines).toHaveLength(2);
    const [goods, rent] = lines.map((line) => line.split('|'));
    expect(goods).toHaveLength(DIOT_FIELDS);
    expect([goods[0], goods[1], goods[2], goods[11], goods[21], goods[50], goods[53]]).toEqual([
      '04',
      '02',
      'AAA010101AAA',
      '201',
      '32',
      '50',
      '01',
    ]);
    expect([rent[7], rent[17], rent[47]]).toEqual(['100', '8', '5']);
    expect(diot.vat).toBe(40.12);
  });

  it('separa lo que no puede ir en el archivo', () => {
    const diot = buildDiot([document(null, {}), document('X', {}), document('XEXX010101000', { foreign: true })]);
    expect(diot.vendors).toHaveLength(0);
    expect(diot.issues).toHaveLength(3);
  });

  it('proveedor global usa tipo 15 y operación 87', () => {
    const [line] = diotText(buildDiot([document('XAXX010101000', { base_0: 9 })])).split('\r\n');
    expect(line.split('|').slice(0, 3)).toEqual(['15', '87', 'XAXX010101000']);
  });

  it('un pago parcial reporta su parte de la base y del IVA', () => {
    const paid = paidTaxDetail({
      amount: 580,
      order_total: 1160,
      vat: 160,
      ieps: 0,
      rate: 1,
      rates: [{ rate: 16, base: 1000 }],
      foreign: false,
    });
    expect(paid).toMatchObject({ base_16: 500, vat_16: 80, base_0: 0, vat_8: 0, operation: '02' });
  });
});

describe('impuestos estimados', () => {
  const month = (collected: number, paid: number) => ({ period: '', collected, paid, difference: collected - paid });

  it('usa el IVA a favor de meses anteriores', () => {
    const months = [month(0, 100), month(150, 0), month(80, 0)];
    expect(estimateVat(months, 1, 20)).toMatchObject({ payable: 0, credit_left: 120 });
    expect(estimateVat(months, 2, 20)).toMatchObject({ payable: 30, credit_used: 120, credit_left: 0 });
    expect(estimateVat(months, 3, 20)).toMatchObject({ payable: 80, credit_used: 0 });
  });

  it('pago provisional: ingresos por coeficiente, menos pérdidas, al 30%, menos lo ya pagado', () => {
    const input = { income: 1_000_000, coefficient: 0.1, losses: 20_000, previous_payments: 4_000 };
    expect(estimateIncomeTax(input)).toMatchObject({ profit: 100_000, base: 80_000, tax: 24_000, payable: 20_000 });
    expect(estimateIncomeTax({ ...input, previous_payments: 90_000 })!.payable).toBe(0);
    expect(estimateIncomeTax({ ...input, coefficient: null })).toBeNull();
    expect(estimateIncomeTax({ ...input, coefficient: 0 })!.payable).toBe(0);
  });

  it('fechas límite, también al cambiar de año', () => {
    expect(dueDate('monthly_taxes', '2026-12', true)).toBe('2027-01-17');
    expect(dueDate('diot', '2027-01', true)).toBe('2027-02-28');
    expect(dueDate('trial_balance', '2026-11', true)).toBe('2027-01-03');
    expect(dueDate('trial_balance', '2026-12', false)).toBe('2027-02-05');
    expect(dueDate('annual', '2026-12', true)).toBe('2027-03-31');
  });
});

describe('gastos por XML', () => {
  it('lee importes, IVA y retenciones sin contar dos veces las del concepto', () => {
    const result = parseReceivedCfdi(cfdi({ withheld: true }));
    expect(result).toMatchObject({
      uuid: 'ABCDEF00-0000-4000-8000-000000000001',
      name: 'PÉREZ & HIJOS',
      date: '2026-11-05',
      folio: 'A12',
      total: 953.33,
      vat: 160,
      vat_withheld: 106.67,
      income_tax_withheld: 100,
      expense: 1000,
    });
    expect(result.tax_detail).toMatchObject({ operation: '03', base_16: 1000, vat_16: 160, vat_withheld: 106.67 });
  });

  it('convierte dólares y separa lo exento', () => {
    expect(parseReceivedCfdi(cfdi({ currency: 'USD' }))).toMatchObject({ total: 23200, vat: 3200, expense: 20000 });
    expect(parseReceivedCfdi(cfdi({ exempt: true })).tax_detail).toMatchObject({ exempt: 1000, vat_16: 0 });
  });

  it('rechaza lo que no es una factura de gasto', () => {
    expect(() => parseReceivedCfdi('hola')).toThrow('No es el XML');
    expect(() => parseReceivedCfdi(cfdi({ type: 'P' }))).toThrow('complemento de pago');
    expect(() => parseReceivedCfdi(cfdi({ type: 'E' }))).toThrow('nota de crédito');
  });
});

describe('pólizas que se repiten y borradores automáticos', () => {
  it('conserva el día y cambia el mes del concepto', () => {
    expect(sameDay('2026-01-31', '2026-02')).toBe('2026-02-28');
    expect(moveMonthName('NÓMINA DE NOVIEMBRE 2026', '2026-11', '2026-12')).toBe('NÓMINA DE DICIEMBRE 2026');
    expect(moveMonthName('Renta de diciembre 2026', '2026-12', '2027-01')).toBe('Renta de enero 2027');
  });

  it('prepara el mes anterior mientras se declara', () => {
    expect(periodsToGenerate('2027-01-10')).toEqual(['2026-12', '2027-01']);
    expect(periodsToGenerate('2027-01-25')).toEqual(['2027-01']);
  });
});
