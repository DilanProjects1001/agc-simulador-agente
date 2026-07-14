# SELFTEST — Simulador de Agente de IA con Herramientas

Autotest ejecutado con `node check.js` (sin navegador). Termina con **exit 0**.

## Qué se prueba
1. **Archivos**: `index.html`, `style.css`, `app.js`, `README.md` y carpeta `ui_shots/`.
2. **Interfaz**: `index.html` contiene título, campo de instrucción, botón ejecutar,
   área de traza, lista de herramientas, campo de clave del modo real y los enlaces
   a `style.css` y `app.js`.
3. **Planificador (tool-use)**:
   - "busca el pedido 114 y avisa por Telegram" → plan empieza por `buscar_en_sheet`
     e incluye `enviar_telegram`.
   - No agrega `enviar_telegram` si la instrucción no lo pide.
   - "actualiza el CRM y resume" → detecta `actualizar_crm` y `resumir`.
4. **Herramientas y ejecución**:
   - `buscar_en_sheet(114)` encuentra a "Acme S.A."; con un id inexistente devuelve error.
   - `ejecutarPlan(...)` produce una traza de 7 pasos, con pasos de tipo `tool`, y el
     resultado final menciona el pedido y Telegram.

## Última corrida
Resultado: **TODO OK (0 fallos)** · `EXIT=0`.

## No cubierto por el autotest
- Render visual y animación paso a paso (se valida con la captura en `ui_shots/`).
- Modo real con LLM (function calling): opcional, requiere clave.
