/**
 * Catálogo de documentos y sus formatos. Aquí no hay empresas: cada razón social elige uno y llena sus opciones.
 * Un formato nuevo = una entrada aquí y su función en `formats/`. La pantalla se arma sola con `options`.
 */
export type FormatOptionType = 'color' | 'text' | 'textarea' | 'number' | 'toggle' | 'select';

export interface FormatOption {
  key: string;
  label: string;
  type: FormatOptionType;
  default: string | number | boolean;
  hint?: string;
  max?: number;
  choices?: Array<{ value: number; label: string }>;
  /** Solo se pide si esa otra opción está encendida. */
  when?: string;
}

export interface FormatDefinition {
  key: string;
  label: string;
  hint: string;
  options: FormatOption[];
}

export interface DocumentDefinition {
  key: string;
  label: string;
  formats: FormatDefinition[];
}

export type FormatOptions = Record<string, string | number | boolean>;

export const STANDARD_FORMAT = 'standard';

export const DOCUMENT_CATALOG: DocumentDefinition[] = [
  {
    key: 'remission',
    label: 'Remisión',
    formats: [
      { key: STANDARD_FORMAT, label: 'Estándar', hint: 'El de Pólux, en una hoja.', options: [] },
      {
        key: 'promissory',
        label: 'Con pagaré',
        hint: 'Encabezado a color, claves del SAT, total con letra, pagaré para firmar y copias.',
        options: [
          { key: 'color', label: 'Color', type: 'color', default: '#1e3a5f' },
          { key: 'contact', label: 'Correo y teléfonos', type: 'textarea', default: '', max: 200, hint: 'Un dato por renglón.' },
          { key: 'slogan', label: 'Lema', type: 'text', default: '', max: 80 },
          { key: 'thanks', label: 'Despedida', type: 'text', default: 'Gracias por su preferencia.', max: 80 },
          {
            key: 'copies',
            label: 'Hojas',
            type: 'select',
            default: 2,
            choices: [
              { value: 1, label: 'Solo original' },
              { value: 2, label: 'Original y copia cliente' },
              { value: 3, label: 'Original, copia cliente y copia archivo' },
            ],
          },
          { key: 'watermark', label: 'Logo de fondo', type: 'toggle', default: true },
          { key: 'promissory', label: 'Pagaré', type: 'toggle', default: true, hint: 'No sale si la venta ya está pagada.' },
          { key: 'interest_rate', label: 'Interés mensual por mora (%)', type: 'number', default: 0, max: 100, when: 'promissory', hint: 'En 0 no se menciona.' },
          { key: 'promissory_city', label: 'Ciudad del pagaré', type: 'text', default: '', max: 60, when: 'promissory', hint: 'Vacía usa la de la sucursal.' },
        ],
      },
    ],
  },
];

export function findDocument(document: string): DocumentDefinition | undefined {
  return DOCUMENT_CATALOG.find((item) => item.key === document);
}

export function findFormat(document: string, format: string): FormatDefinition | undefined {
  return findDocument(document)?.formats.find((item) => item.key === format);
}

/** Deja solo opciones conocidas y válidas; lo que falte o esté mal toma su valor inicial. */
export function normalizeOptions(definition: FormatDefinition, raw: unknown): FormatOptions {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(definition.options.map((option) => [option.key, optionValue(option, source[option.key])]));
}

function optionValue(option: FormatOption, value: unknown): string | number | boolean {
  if (value === undefined || value === null) return option.default;
  switch (option.type) {
    case 'toggle':
      return value === true;
    case 'color':
      return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : option.default;
    case 'number': {
      const number = Number(value);
      return Number.isFinite(number) ? Math.min(Math.max(number, 0), option.max ?? Number.MAX_SAFE_INTEGER) : option.default;
    }
    case 'select':
      return option.choices?.some((choice) => choice.value === Number(value)) ? Number(value) : option.default;
    default:
      return String(value).trim().slice(0, option.max ?? 200);
  }
}
