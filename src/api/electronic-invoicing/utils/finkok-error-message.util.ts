const BY_CODE: Record<string, string> = {
  '702':
    'Finkok no reconoció el usuario o la contraseña de este ambiente. Revísalos en Configuración, integración Finkok.',
};

const ENGLISH =
  /\b(sorry|error|when|validating|reseller|user|please|failed|invalid|unable|password|username)\b/i;

export function finkokErrorMessage(code: string | null | undefined, raw: string | null | undefined): string {
  const codigo = String(code || '').trim();
  const text = String(raw || '').trim();
  const known = codigo ? BY_CODE[codigo] : undefined;
  if (known) {
    return `${codigo}: ${known}`;
  }
  if (!text || ENGLISH.test(text)) {
    return codigo
      ? `${codigo}: Finkok rechazó la operación. Revisa el ambiente y las credenciales.`
      : 'Finkok rechazó la operación. Revisa el ambiente y las credenciales.';
  }
  return codigo ? `${codigo}: ${text}` : text;
}

export function stampRejectionMessage(
  code: string | null | undefined,
  raw: string | null | undefined,
  extra: string | null | undefined,
  fecha: string | null | undefined,
  postalCode: string | null | undefined,
): string {
  let message = finkokErrorMessage(code, raw);
  if (String(code || '').trim() === '401' && fecha) {
    const lugar = postalCode ? `, código postal ${postalCode}` : '';
    message += `. Fecha enviada ${fecha}${lugar}. Finkok la compara con la hora de ese código postal: no puede ir adelantada ni tener más de 72 horas.`;
  }
  const detail = extra?.trim();
  if (detail) {
    message += ` ${detail}`;
  }
  return message;
}

/**
 * Traduce el ExtraInfo de una incidencia (errores de esquema XSD del SAT, en inglés) a un
 * detalle en español. Si no se reconoce, devuelve el texto tal cual para no perder la causa.
 */
export function satSchemaDetail(extra: string | null | undefined): string | null {
  const text = String(extra || '').trim();
  if (!text) return null;
  const match = /Element '(?:\{[^}]*\})?\/?([^']+)', attribute '([^']+)': \[facet '([^']+)'\] The value '([^']*)'/.exec(text);
  if (!match) return `Detalle del SAT: ${text}`;
  const [, element, attribute, facet, value] = match;
  if (/^Placa(VM)?$/.test(attribute)) {
    return `La placa «${value}» no es válida para el SAT: debe tener de 5 a 7 letras o números, sin guiones ni espacios. Corrígela en el camión o remolque.`;
  }
  const rule = facet === 'pattern' ? 'no tiene el formato permitido' : facet === 'enumeration' ? 'no está en el catálogo del SAT' : `no cumple la regla ${facet}`;
  return `El SAT rechazó ${attribute} = «${value}» en ${element}: ${rule}.`;
}
