# Simulador de Agente de IA con Herramientas

App web que muestra cómo funciona un **agente de IA con "tool-use"**: escribes una
instrucción en lenguaje natural y el agente **razona, elige la herramienta correcta**
(buscar en la hoja, enviar Telegram, actualizar el CRM, resumir) y ejecuta un
**plan paso a paso** con una traza visible. Es la habilidad más pedida hoy en
automatización con LLM (agentes, n8n/Make, bots de mensajería).

## 🌐 Demo en vivo
**https://agc-simulador-agente.pages.dev** (desplegado en Cloudflare Pages).

![Captura de la app](ui_shots/iter_1.png)

## Qué requisito de empleo demuestra
Ofertas reales piden "agentes de IA con function calling / tool-use que decidan qué
herramienta ejecutar y orquesten pasos (Telegram/WhatsApp, CRM, Sheets)". Este proyecto
demuestra justo esa orquestación, sin depender de servicios externos.

## Cómo abrirla
1. Abre `index.html` con doble clic (o arrástralo al navegador).
2. Listo. **No necesita instalar nada, ni conexión, ni claves.**

## Ejemplo de uso
1. Escribe (o elige) una instrucción, por ejemplo:
   *"busca el pedido 114 y avisa al cliente por Telegram"*.
2. Pulsa **▶ Ejecutar agente**.
3. Verás la traza: el agente analiza, llama a `buscar_en_sheet(114)`, luego a
   `enviar_telegram(...)` con el estado del pedido, y da un **resultado final**.
- Truco: `index.html?q=TU_INSTRUCCION&instant=1` ejecuta la traza completa al abrir.

## Herramientas simuladas
- `buscar_en_sheet(pedido_id)` — consulta un pedido en datos sintéticos.
- `enviar_telegram(destino, mensaje)` — notifica al cliente.
- `actualizar_crm(cliente, campo, valor)` — registra el contacto.
- `resumir(texto)` — genera un resumen breve.

## Modo real con LLM (opcional)
En el panel "⚙️ Modo real con LLM" puedes pegar una clave de OpenAI o Anthropic para
usar *function calling* real. Sin clave, todo corre en **modo simulado** (por defecto).

## Autotest
Ejecuta `node check.js` para validar la lógica sin navegador (debe terminar con
`exit 0`). Ver `SELFTEST.md`.

## Estructura
- `index.html`, `style.css`, `app.js` — la app (sin CDNs).
- `check.js` — autotest en Node · `ui_shots/` — capturas.
