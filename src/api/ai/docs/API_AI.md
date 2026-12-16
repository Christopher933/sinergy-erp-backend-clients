# API · Inteligencia artificial por organización

## 2026-12-15 — Configuración de IA y lectura de licencia del chofer

**Qué cambió:** cada organización configura su propio proveedor de IA (por ahora Claude de Anthropic), su llave y el modelo. Primera función: leer la foto de la licencia en Logística › Agregar chofer.
**Por qué:** cada empresa paga su consumo de IA con su cuenta; las funciones con IA se irán sumando sobre esta misma configuración.

### Endpoints (`tenant/ai`)
| Método | Ruta | Permiso | Qué hace |
|---|---|---|---|
| GET | `settings` | `settings:ViewMenu` | Proveedor, modelo, activa, `key_hint` (últimos 4), proveedores y funciones disponibles |
| PUT | `settings` | `settings:ViewMenu` | Guarda `{ provider, api_key?, model?, is_enabled? }`; `api_key` vacío conserva la guardada |
| DELETE | `settings` | `settings:ViewMenu` | Quita la IA de la organización |
| POST | `settings/test` | `settings:ViewMenu` | Valida llave y modelo (`models.retrieve`, sin gastar tokens) |
| POST | `driver-license/read` | `Shipping:Read` | Multipart `file` (JPG/PNG/WEBP, ≤5 MB) → datos de la licencia; la imagen no se guarda |

### Almacenamiento
- Tabla `third_party_configs` (ya existía): una fila por organización con `metadata.category = 'ai'`, `metadata.model`, `metadata.key_hint`.
- La llave se cifra con aes-256-gcm usando `ENCRYPTION_KEY` (`AiSecretCipherService`). Si falta la variable, falla solo la IA, no el arranque.

### Proveedores
- Definidos en `ai.constants.ts` (`AI_PROVIDERS`): campos que pide, modelos y modelo por defecto (`claude-opus-5-5`).
- Llamadas en `AiClientService` (SDK `@anthropic-ai/sdk`, cargado al usarse). Opus/Sonnet 5.5 llevan respaldo del servidor (`fallbacks: "default"`).
- Para sumar un proveedor: agregarlo a `AI_PROVIDERS` y su rama en `AiClientService`.

### Lectura de licencia
- `DriverLicenseReaderService` → `extractFromImage` con structured outputs (`DRIVER_LICENSE_SCHEMA`).
- `normalizeDriverLicense` limpia nombres, número, fecha de vencimiento (`is_expired`), CURP/RFC; si no hay RFC pero sí CURP, `rfc_prefix` = primeras 10 del CURP.
- Errores del proveedor (llave inválida, sin saldo, límite) se traducen a mensajes en español.
