# 06. Personalizacion de Storefront y Plantillas de Landing

## 1. Descripcion General del Modulo

El modulo de personalizacion accesible en [`/admin/personalizacion`](../../frontend/src/app/%28dashboard%29/admin/personalizacion/page.tsx) permite a los administradores de franquicia (`TenantAdmin`) configurar la identidad visual de su vitrina comercial, disenar banners interactivos y seleccionar plantillas de diseno sin requerir despliegues de codigo ni reinicios de servidores.

---

## 2. Arquitectura de Componentes del Personalizador

```mermaid
flowchart TD
    Page["/admin/personalizacion (page.tsx)"] --> CustomizerView[StorefrontCustomizerView.tsx]
    
    CustomizerView --> Branding[StorefrontBrandingSection.tsx]
    CustomizerView --> Operations[StorefrontOperationsSection.tsx]
    CustomizerView --> HeroEditor[HeroSlidesEditor.tsx]
    CustomizerView --> PromoEditor[PromoBannersEditor.tsx]
    CustomizerView --> LayoutPicker[Selector de LandingLayoutTemplate]
    
    Branding -->|Logo, Colores Hex, Tagline| FormState[Estado React Hook Form]
    Operations -->|Tarifas, Canales, Cuentas Bancarias| FormState
    HeroEditor -->|Array de Diapositivas JSON| FormState
    PromoEditor -->|Array de Banners JSON| FormState
    LayoutPicker -->|asadero-clasico / steakhouse-gourmet| FormState
    
    FormState -->|PUT /api/tenants/current/storefront| Backend[Backend .NET 8]
    Backend -->|Persistencia en PostgreSQL| DB[(TenantSettings)]
```

### 2.1. Desglose de Secciones Modulares

| Componente | Archivo Fuente | Responsabilidad Operativa |
| :--- | :--- | :--- |
| **Identidad y Marca** | `StorefrontBrandingSection.tsx` | Selector de color primario, hover y acento en tiempo real, URL del logo, dominio propio (`CustomDomain`), eslogan y subtitulo hero. |
| **Operaciones y Tarifas** | `StorefrontOperationsSection.tsx` | Tarifa base de delivery (`BaseDeliveryFee`), interruptores de servicio (delivery/takeout/dine-in), metodos de cobro y datos de cuenta bancaria. |
| **Editor de Hero Slides** | `HeroSlidesEditor.tsx` | Gestion interactiva de carrusel hero: agregar, reordenar y alternar diapositivas con badge, titular, subtitulo y boton de accion. |
| **Editor de Banners** | `PromoBannersEditor.tsx` | Administracion de banners intermedios para promociones especiales o combos de temporada. |
| **Vista Maestra** | `StorefrontCustomizerView.tsx` | Orquesta los paneles, maneja estados asincronos (`idle`, `loading`, `error`, `success`) y previsualizacion. |

---

## 3. Motor de Plantillas de Landing Page (`layouts/`)

La plataforma soporta multiples plantillas visuales intercambiables alojadas en `frontend/src/features/tenant/layouts/`:

### 3.1. Plantilla Asadero Clasico (`AsaderoClassicLandingLayout.tsx`)
* **Identificador:** `asadero-clasico`
* **Estilo Visual:** Inspirado en asaderos tradicionales ecuatorianos al carbon y cadenas de pollo frito (rojos vivos, contrastes claros, tipografia Barlow condensada en titulares y badges llamativos).
* **Estructura de Bloques:**
  1. Barra de accesos directos operacionales (si esta habilitada en `QuickLinksEnabled`).
  2. Banner Hero con carrusel dinamico de slides.
  3. Banners promocionales de combos y descuentos.
  4. Selector de categorias con ancla suave y buscador rapido.
  5. Cuadricula de productos con adicion directa al carrito.
  6. Seccion de sucursales con mapa, telefonos y horarios.

### 3.2. Plantilla Steakhouse Gourmet (`SteakhouseGourmetLandingLayout.tsx`)
* **Identificador:** `steakhouse-gourmet`
* **Estilo Visual:** Disenado para parrillas argentinas, cortes finos Angus y restaurantes de carnes maduradas (tonos verdes esmeralda profundos `#047857` o cobrizos, fondos oscuros sofisticados y tipografia sobria).
* **Estructura de Bloques:**
  1. Encabezado sobrio con enfasis en procedencia de carnes y leña de quebracho.
  2. Hero centrado con badges de maduracion y terminos de coccion.
  3. Catalogo con fotos de cortes a pantalla completa y detalles de gramaje.

### 3.3. Plantilla Fast-Casual Urbano (`FastCasualUrbanLandingLayout.tsx`)
* **Identificador:** `fast-casual-urbano`
* **Estilo Visual:** Disenado para pizzerias artesanales, hamburgueserias smash, sushis y dark kitchens urbanas (fondos blancos ultra limpios, badges redondeados backdrop-blur, botones solidos y presentacion de producto de conversion inmediata).
* **Estructura de Bloques:**
  1. Hero fotografico a sangre completa con selector de servicio dual.
  2. Banners a 2 columnas con promociones y especialidades.
  3. Catalogo de comida rapida con filtros horizontales tipo capsula.
  4. Formulario de contacto y sucursales geolocalizadas.

---

## 4. Almacenamiento y Taxonomía Canónica de Imágenes (`public/images/`)

La carpeta `frontend/public/images/` implementa una separación estricta en tres dominios canónicos para garantizar orden, escalabilidad multi-tenant y cero colisiones:

```
frontend/public/images/
├── platform/               # Identidad y banners de la plataforma global SaaS
│   ├── logo.png
│   └── hero-platform.webp
├── shared/                 # Recursos compartidos y fallbacks genéricos
│   └── placeholders/
│       ├── logo-default.png
│       └── dish-default.webp
└── tenants/                # Activos aislados por comercio y cargas dinámicas
    ├── la-granjita/
    │   ├── identidad/logo.png
    │   ├── banners/hero-*.jpg, promo-*.jpg
    │   └── menu/*.webp
    ├── brasas-del-valle/
    │   ├── identidad/logo.png
    │   ├── banners/hero-*.jpg, promo-*.jpg
    │   └── menu/*.webp
    └── uploads/            # Cargas dinámicas mediante API
```

* **Plataforma Global (`platform/`):** Logotipo general del portal multimarca y fotografía del Hero de bienvenida en la raíz `/`.
* **Recursos Compartidos (`shared/placeholders/`):** Fallbacks predeterminados (`logo-default.png`, `dish-default.webp`) para cualquier comercio o producto nuevo creado sin activos asignados.
* **Comercios Aislados (`tenants/{slug}/`):** Cada restaurante afiliado dispone de su propio espacio de identidad visual, carrusel y catálogo.
* **API de Carga (`POST /api/uploads`):** Admite archivos PNG, WebP, JPEG o SVG de hasta 5 MB, sanitiza los nombres de archivo con UUID y los almacena en `public/images/tenants/uploads/` retornando la URL pública lista para asociarse al catálogo o marca.

---

## 5. Persistencia y Contrato de API

Las modificaciones efectuadas en el personalizador se transmiten mediante una llamada unica atomica:

* **Endpoint:** `PUT /api/tenants/current/storefront`
* **Autorizacion Requerida:** Roles `TenantAdmin` o `SuperAdmin`.
* **Payload JSON:**
  ```json
  {
    "name": "La Granjita Asadero",
    "tagline": "El mejor pollo al carbon desde 1998",
    "description": "Pollos y carnes a la brasa con lena natural.",
    "heroSubtitle": "Personaliza tu orden con papas rusticas y aji artesanal",
    "logoUrl": "https://.../logo.png",
    "brandPrimaryColor": "#E4002B",
    "brandPrimaryHoverColor": "#C40024",
    "brandAccentColor": "#F59E0B",
    "contactPhone": "0987654321",
    "contactEmail": "contacto@lagranjita.com",
    "landingLayoutTemplate": "asadero-clasico",
    "baseDeliveryFee": 1.50,
    "enableDelivery": true,
    "enableTakeout": true,
    "enableDineIn": false,
    "acceptsCash": true,
    "acceptsBankTransfer": true,
    "acceptsCard": false,
    "bankInfo": {
      "bankName": "Banco Pichincha",
      "accountType": "Corriente",
      "accountNumber": "2100123456",
      "accountHolder": "La Granjita S.A.S.",
      "taxId": "1792345678001"
    },
    "heroSlides": [],
    "promotionalBanners": [],
    "termsAndConditionsMarkdown": "...",
    "privacyPolicyMarkdown": "..."
  }
  ```

---

## 7. Landing Registry Multi-Tenant y Multi-Sucursal (Landings a Medida por Código)

Además de las tres plantillas configurables desde base de datos (`asadero-clasico`, `steakhouse-gourmet`, `fast-casual-urbano`), el storefront cuenta con un registro desacoplado en `frontend/src/features/tenant/landings/` que permite diseñar landings 100% personalizadas en código React/Next.js por comercio o por sucursal individual sin alterar el rendimiento ni el bundle de otros establecimientos.

### 7.1. Jerarquía Determinística de Resolución (`registry.ts`)
`RestaurantStorefrontView` resuelve la sucursal activa (`activeBranch`) y delega en `resolveTenantLanding(...)` siguiendo este orden de prioridad:

1. **Override por Tenant + Sucursal (`CUSTOM_BRANCH_LANDINGS`):**
   - Clave por ID numérico (`"{slug}:{branchId}"`, ej. `"la-granjita:1"`) o por nombre normalizado sin tildes (`"{slug}:{normalizeBranchKey(branch.name)}"`, ej. `"la-granjita:guamani"`).
2. **Override por Tenant (`CUSTOM_TENANT_LANDINGS`):**
   - Clave por slug del establecimiento (`"{slug}"`, ej. `"la-granjita"`).
3. **Plantilla Configurable en BD (`TEMPLATE_LANDINGS`):**
   - Usa `tenant.landingLayoutTemplate` con fallback seguro a `asadero-clasico`.

### 7.2. Code Splitting y Estructura de Carpetas
* Cada entrada personalizada se registra mediante `createLazyLanding(...)` (`next/dynamic` con `LandingSkeleton`), aislando los chunks por comercio.
* Contrato único `TenantLandingProps`: `{ tenant, activeBranch }`.
* Convención de archivos:
  - `frontend/src/features/tenant/landings/custom/<slug>/<TenantName>Landing.tsx`
  - `frontend/src/features/tenant/landings/custom/<slug>/sections/*`
  - `frontend/src/features/tenant/landings/custom/<slug>/branches/<BranchName>Landing.tsx`

---

## 8. Analítica y Meta Pixel Multi-Tenant y Multi-Sucursal

La plataforma soporta seguimiento de conversiones con **Meta Pixel (Facebook / Instagram Ads)** de forma nativa y aislada por comercio y sucursal, sin identificadores hardcodeados en la plantilla global.

### 8.1. Modelo de Datos y Prioridad de Resolución
* **Nivel Marca (`TenantSetting.MetaPixelId`):** identificador numérico del píxel principal del comercio (validado en backend y frontend con `^\d{10,20}$`). Editable desde `/admin/personalizacion` (`PUT /api/tenants/current/storefront`).
* **Nivel Sucursal (`Branch.MetaPixelIdOverride`):** override opcional para franquicias con cuentas publicitarias independientes por sede (`PUT /api/branches/{id}/schedule`).
* **Regla de Resolución Efectiva (`resolveActiveMetaPixelId`):**
  1. `activeBranch.metaPixelIdOverride` (si existe y es válido).
  2. `tenant.metaPixelId` (herencia por defecto de la marca).
  3. `null` (si ninguno está configurado, no se inyecta `fbevents.js`).

### 8.2. Aislamiento SPA y Embudo de Eventos
* **Carga Perezosa e Idempotente (`frontend/src/shared/lib/meta-pixel.ts`):** `MetaPixelTracker` (montado en `(storefront)/layout.tsx`) omite la carga en la portada global de plataforma (`isPlatformRoot`) y para roles internos (`SuperAdmin`, `TenantAdmin`, `BranchManager`, `KitchenStaff`, `Cashier`, `Driver`).
* **Aislamiento entre Comercios (`trackSingle`):** todos los eventos se despachan con `fbq('trackSingle', pixelId, eventName, params, options)` en lugar de `fbq('track', ...)` para impedir contaminación cruzada si un visitante navega entre distintos establecimientos en la misma sesión.

| Evento Meta | Disparador en Frontend | Parámetros Enviados |
| :--- | :--- | :--- |
| `PageView` | Carga inicial y cada cambio de ruta (`MetaPixelTracker`) | N/A |
| `AddToCart` | Agregado directo 1-tap (`ProductCard`) o desde modal (`ModifierModal`) | `value`, `currency`, `content_name`, `content_category`, `content_ids`, `content_type`, `num_items` |
| `InitiateCheckout` | Botón continuar / ir a pagar (`CartDrawerSummary`) | `value`, `currency`, `content_ids`, `content_type`, `num_items` |
| `Purchase` | Orden confirmada en backend (`CheckoutForm`) | `value` (total real), `currency`, `content_ids`, `content_type`, `num_items`, `eventID` (`orderId`) |
| `Contact` | Clic en acceso flotante de WhatsApp (`FloatingWhatsAppButton`) | N/A |

---

## 9. Modos Comerciales de Vitrina (`StorefrontMode`) y Despacho por WhatsApp

La capa frontend adapta dinamicamente toda la vitrina a partir de `tenant.storefrontMode`, gobernado exclusivamente por `SuperAdmin` desde `/superadmin` (`PlatformTenantsGovernanceView` y `CreateTenantModal`) y expuesto en modo solo lectura para `TenantAdmin` en `/admin/personalizacion` (`StorefrontOperationsSection`).

### 9.1. Motor Centralizado de Capacidades (`storefrontCapabilities.ts`)
Ubicado en `frontend/src/features/tenant/lib/storefrontCapabilities.ts`, expone `getStorefrontCapabilities(mode)` como unica fuente de verdad:

| Capacidad | `FullEcommerce` (`0`) | `WhatsAppCatalog` (`1`) | `LandingOnly` (`2`) |
| :--- | :---: | :---: | :---: |
| `canOrderOnline` | `true` | `false` | `false` |
| `canUseCart` | `true` | `true` | `false` |
| `checkoutViaWhatsApp` | `false` | `true` | `false` |
| `isReadOnlyMenu` | `false` | `false` | `true` |
| `showCustomerAuth` | `true` | `false` | `false` |
| `showOrderTracking` | `true` | `false` | `false` |

### 9.2. Adaptacion de Componentes y Constructor de URLs WhatsApp (`whatsappUrlBuilder.ts`)
* **Resolucion Multi-Sucursal:** `resolveWhatsAppPhone(activeBranch, tenant)` prioriza `branch.whatsAppPhone` -> `branch.phone` -> `tenant.contactPhone` con normalizacion E.164 (`593`).
* **Navegacion (`StorefrontHeader`, `StorefrontHeaderNav`, `MobileBottomNav`, `StorefrontMobileDrawer`, `StorefrontFooter`):** En `LandingOnly` y `WhatsAppCatalog` se ocultan "Mis Pedidos" y el acceso publico de comensales; `StorefrontFooter` conserva un enlace discreto `"Acceso equipo"` hacia `/[slug]/login`.
* **Catalogo (`ProductCard`):** En `LandingOnly`, el menu opera en solo lectura y reemplaza el boton de carrito por `"Consultar"` con mensaje prearmado hacia WhatsApp de la sucursal activa.
* **Bolsa (`CartDrawer` / `CartDrawerSummary` / `FloatingCartBar`):** En `LandingOnly` la bolsa queda deshabilitada. En `WhatsAppCatalog`, el boton principal cambia a `"Pedir por WhatsApp"` y abre `buildWhatsAppOrderUrl(...)` con el detalle de productos, modificadores, sucursal y total estimado.
* **PWA Dinamica (`app/manifest.json/route.ts`):** Omite el shortcut `"Mis Pedidos"` cuando `showOrderTracking === false`.

### 9.3. Idiomas Dinamicos y Boton de Descarga PWA por Marca y Sucursal (`localeResolution.ts` y `FloatingPwaInstallButton.tsx`)
* **Nivel Marca (`/admin/personalizacion` — `StorefrontLocalizationSection.tsx` y `StorefrontBrandingSection.tsx`):** Permite elegir el idioma principal (`defaultLocale`), activar/desactivar `es`/`en` en `supportedLocales` y activar/desactivar el boton flotante de descarga/instalacion de App PWA (`enablePwaInstallPrompt`).
* **Nivel Sucursal (`/admin/sucursales` — `BranchLocaleOverridesSection.tsx` en `BranchScheduleEditorModal.tsx`):** Permite heredar o sobrescribir por sede los idiomas (`Solo Espanol`, `Solo Ingles`, `Bilingue ES + EN`), el numero `whatsAppPhone` dedicado y la visibilidad del boton flotante de descarga PWA (`enablePwaInstallPromptOverride`: heredar / mostrar / ocultar).
* **Resolucion en Vitrina:** `resolveEffectiveLocales(tenant, activeBranch)` alimenta `LanguageSwitcher` y `TenantThemeProvider`; `FloatingPwaInstallButton` evalua `effectiveEnablePwaInstallPrompt` de la sucursal activa con fallback a `tenant.enablePwaInstallPrompt` y no renderiza nada cuando esta deshabilitado.

---

## Navegacion de Documentacion
* **Anterior:** [05. Flujo de Checkout y Resolucion de Cobertura](./05-flujo-checkout-y-cobertura.md)
* **Siguiente:** [01. Infraestructura Local con Docker Compose](../05-despliegue-y-operaciones/01-infraestructura-docker.md)
* **Indice General:** [README Principal](../../README.md)

