/* =========================================================================
   Autotest — Simulador de Agente de IA con Herramientas
   Valida sin navegador:
     1) Archivos clave.
     2) Elementos de la interfaz en index.html.
     3) Planificador elige las herramientas correctas según la instrucción.
     4) Herramientas simuladas y ejecución del plan producen una traza válida.
   Termina con exit 0 si todo pasa; exit 1 si algo falla.
   ========================================================================= */
'use strict';
const fs = require('fs');
const path = require('path');

let fallos = 0;
function ok(d) { console.log('  [OK] ' + d); }
function fail(d) { console.log('  [FALLA] ' + d); fallos++; }
function comprobar(cond, d) { cond ? ok(d) : fail(d); }

const dir = __dirname;
console.log('== Autotest: Simulador de Agente de IA con Herramientas ==\n');

/* 1) Archivos */
console.log('1) Archivos del proyecto');
['index.html', 'style.css', 'app.js', 'README.md'].forEach(function (f) {
  comprobar(fs.existsSync(path.join(dir, f)), 'existe ' + f);
});
comprobar(fs.existsSync(path.join(dir, 'ui_shots')), 'existe carpeta ui_shots/');

/* 2) index.html */
console.log('\n2) Elementos de la interfaz (index.html)');
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf-8');
[
  ['título', /Simulador de Agente de IA con Herramientas/],
  ['campo de instrucción', /id="entradaInstruccion"/],
  ['botón ejecutar', /id="btnEjecutar"/],
  ['área de traza', /id="traza"/],
  ['lista de herramientas', /id="listaTools"/],
  ['modo real (clave)', /id="claveLLM"/],
  ['enlace a style.css', /style\.css/],
  ['enlace a app.js', /app\.js/]
].forEach(function (p) { comprobar(p[1].test(html), 'contiene ' + p[0]); });

/* 3) y 4) Lógica */
console.log('\n3) Planificador (elección de herramientas)');
const a = require(path.join(dir, 'app.js'));
const { planificar, ejecutarPlan, toolBuscarEnSheet, HERRAMIENTAS } = a;

const p1 = planificar('busca el pedido 114 y avisa al cliente por Telegram').map(function (x) { return x.tool; });
comprobar(p1[0] === 'buscar_en_sheet', 'plan empieza por buscar_en_sheet');
comprobar(p1.indexOf('enviar_telegram') !== -1, 'plan incluye enviar_telegram');
comprobar(planificar('busca 114').every(function (x) { return x.tool !== 'enviar_telegram'; }),
  'no agrega Telegram si no se pide');
const p2 = planificar('consulta el pedido 205, actualiza el CRM y resume').map(function (x) { return x.tool; });
comprobar(p2.indexOf('actualizar_crm') !== -1 && p2.indexOf('resumir') !== -1,
  'detecta actualizar_crm y resumir');
comprobar(HERRAMIENTAS.length === 4, 'hay 4 herramientas declaradas');

console.log('\n4) Herramientas y ejecución del plan');
const b = toolBuscarEnSheet(114);
comprobar(b.ok && b.pedido.cliente === 'Acme S.A.', 'buscar_en_sheet encuentra el pedido 114');
comprobar(toolBuscarEnSheet(999).ok === false, 'buscar_en_sheet falla con pedido inexistente');

const ejec = ejecutarPlan('busca el pedido 114 y avisa al cliente por Telegram');
comprobar(Array.isArray(ejec.pasos) && ejec.pasos.length >= 6, 'la traza tiene varios pasos (' + ejec.pasos.length + ')');
comprobar(ejec.pasos.some(function (s) { return s.tipo === 'tool'; }), 'la traza incluye pasos de tipo tool');
comprobar(/114/.test(ejec.final) && /Telegram/i.test(ejec.final), 'el resultado final menciona el pedido y Telegram');

/* ---------- Resultado ---------- */
console.log('\n===============================');
if (fallos === 0) {
  console.log('RESULTADO: TODO OK ✔  (0 fallos)');
  process.exit(0);
} else {
  console.log('RESULTADO: ' + fallos + ' fallo(s) ✘');
  process.exit(1);
}
