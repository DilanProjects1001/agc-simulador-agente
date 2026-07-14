/* =========================================================================
   Simulador de Agente de IA con Herramientas (tool-use) — modo simulado.
   Sin dependencias, sin CDNs, sin backend.
   Flujo del agente:  razonar -> elegir herramienta -> ejecutar -> responder.
   Herramientas: buscar_en_sheet, enviar_telegram, actualizar_crm, resumir.
   ========================================================================= */

/* ---------- Datos sintéticos (hoja de pedidos ficticia) ---------- */
const PEDIDOS = [
  { id: 114, cliente: 'Acme S.A.',            telegram: '@acme_compras',   estado: 'En preparación', total: '$1,452.00', fecha_entrega: '20/05/2026' },
  { id: 205, cliente: 'Comercial Andina Ltda.', telegram: '@andina',        estado: 'En camino',      total: '$980.00',   fecha_entrega: '18/05/2026' },
  { id: 331, cliente: 'Grupo Sol S.A.',        telegram: '@gruposol',       estado: 'Entregado',      total: '$3,120.00', fecha_entrega: '10/05/2026' }
];

/* ---------- Catálogo de herramientas (como en function calling) ---------- */
const HERRAMIENTAS = [
  { nombre: 'buscar_en_sheet',  desc: 'Busca un pedido por su número en la hoja de datos.' },
  { nombre: 'enviar_telegram',  desc: 'Envía un mensaje al cliente por Telegram.' },
  { nombre: 'actualizar_crm',   desc: 'Actualiza el estado o un campo del cliente en el CRM.' },
  { nombre: 'resumir',          desc: 'Genera un resumen breve de la información recopilada.' }
];

/* ---------- Implementación (simulada) de cada herramienta ---------- */
function toolBuscarEnSheet(pedidoId) {
  const p = PEDIDOS.find(function (x) { return x.id === Number(pedidoId); });
  if (!p) return { ok: false, error: 'No se encontró el pedido ' + pedidoId };
  return { ok: true, pedido: p };
}
function toolEnviarTelegram(destino, mensaje) {
  return { ok: true, destino: destino, mensaje: mensaje, entregado: true };
}
function toolActualizarCrm(cliente, campo, valor) {
  return { ok: true, cliente: cliente, campo: campo, valor: valor, registrado: true };
}
function toolResumir(texto) {
  const limpio = String(texto).replace(/\s+/g, ' ').trim();
  return { ok: true, resumen: limpio.length > 160 ? limpio.slice(0, 157) + '...' : limpio };
}

/* ---------- Planificador: decide qué herramientas usar y en qué orden ----------
   Heurística por palabras clave (simula el razonamiento del LLM). */
function planificar(instruccion) {
  const t = instruccion.toLowerCase();
  const plan = [];
  const num = (instruccion.match(/\b(\d{2,6})\b/) || [])[1] || null;

  const quiereBuscar = /(busca|buscar|consulta|pedido|orden|estado|ver)/.test(t) || num;
  const quiereTelegram = /(telegram|avisa|avísale|notifica|mensaje|escrib|whatsapp|contacta)/.test(t);
  const quiereCrm = /(crm|actualiza|marca|registra|actualizar|guardar en el crm)/.test(t);
  const quiereResumen = /(resume|resumen|resumir|informe|report)/.test(t);

  if (quiereBuscar) plan.push({ tool: 'buscar_en_sheet', args: { pedido_id: num || 114 } });
  if (quiereTelegram) plan.push({ tool: 'enviar_telegram', args: { destino: '(cliente del pedido)', mensaje: '(estado del pedido)' } });
  if (quiereCrm) plan.push({ tool: 'actualizar_crm', args: { cliente: '(cliente del pedido)', campo: 'ultimo_contacto', valor: 'hoy' } });
  if (quiereResumen) plan.push({ tool: 'resumir', args: { texto: '(información recopilada)' } });

  // Si no se reconoció nada, por defecto se intenta buscar y resumir.
  if (plan.length === 0) {
    plan.push({ tool: 'buscar_en_sheet', args: { pedido_id: num || 114 } });
    plan.push({ tool: 'resumir', args: { texto: '(información recopilada)' } });
  }
  return plan;
}

/* ---------- Ejecución del plan: produce una lista de PASOS de traza ---------- */
function ejecutarPlan(instruccion) {
  const plan = planificar(instruccion);
  const pasos = [];
  let contexto = { pedido: null };

  pasos.push({ tipo: 'razonar', titulo: 'Analizando la instrucción',
    cuerpo: 'Interpreto la petición del usuario y decido el plan de herramientas a usar (' +
      plan.map(function (p) { return p.tool; }).join(' → ') + ').' });

  plan.forEach(function (accion) {
    let resultado, cuerpoTool, cuerpoRes;

    if (accion.tool === 'buscar_en_sheet') {
      const id = accion.args.pedido_id;
      resultado = toolBuscarEnSheet(id);
      cuerpoTool = 'Llamo a buscar_en_sheet({ pedido_id: ' + id + ' })';
      if (resultado.ok) {
        contexto.pedido = resultado.pedido;
        cuerpoRes = 'Pedido ' + resultado.pedido.id + ' → cliente ' + resultado.pedido.cliente +
          ', estado: ' + resultado.pedido.estado + ', total: ' + resultado.pedido.total +
          ', entrega: ' + resultado.pedido.fecha_entrega + '.';
      } else {
        cuerpoRes = '⚠️ ' + resultado.error;
      }
    } else if (accion.tool === 'enviar_telegram') {
      const destino = contexto.pedido ? contexto.pedido.telegram : '@cliente';
      const mensaje = contexto.pedido
        ? 'Hola ' + contexto.pedido.cliente + ', tu pedido ' + contexto.pedido.id +
          ' está "' + contexto.pedido.estado + '". Entrega estimada: ' + contexto.pedido.fecha_entrega + '.'
        : 'Mensaje al cliente.';
      resultado = toolEnviarTelegram(destino, mensaje);
      cuerpoTool = 'Llamo a enviar_telegram({ destino: "' + destino + '" })';
      cuerpoRes = '✅ Mensaje entregado a ' + destino + ':\n"' + mensaje + '"';
    } else if (accion.tool === 'actualizar_crm') {
      const cliente = contexto.pedido ? contexto.pedido.cliente : '(cliente)';
      resultado = toolActualizarCrm(cliente, 'ultimo_contacto', 'hoy');
      cuerpoTool = 'Llamo a actualizar_crm({ cliente: "' + cliente + '", campo: "ultimo_contacto" })';
      cuerpoRes = '✅ CRM actualizado: ' + cliente + ' · ultimo_contacto = hoy.';
    } else if (accion.tool === 'resumir') {
      const base = contexto.pedido
        ? 'Pedido ' + contexto.pedido.id + ' de ' + contexto.pedido.cliente + ': ' +
          contexto.pedido.estado + ', total ' + contexto.pedido.total + '.'
        : instruccion;
      resultado = toolResumir(base);
      cuerpoTool = 'Llamo a resumir({ texto: "..." })';
      cuerpoRes = '📝 ' + resultado.resumen;
    }

    pasos.push({ tipo: 'razonar', titulo: 'Elijo la herramienta: ' + accion.tool,
      cuerpo: HERRAMIENTAS.find(function (h) { return h.nombre === accion.tool; }).desc });
    pasos.push({ tipo: 'tool', titulo: 'Ejecutando ' + accion.tool, cuerpo: cuerpoTool });
    pasos.push({ tipo: 'resultado', titulo: 'Resultado de ' + accion.tool, cuerpo: cuerpoRes });
  });

  // Respuesta final del agente
  let finalTxt;
  if (contexto.pedido) {
    finalTxt = 'Listo. Consulté el pedido ' + contexto.pedido.id + ' (' + contexto.pedido.cliente +
      '), estado "' + contexto.pedido.estado + '"';
    if (plan.some(function (p) { return p.tool === 'enviar_telegram'; })) finalTxt += ', avisé al cliente por Telegram';
    if (plan.some(function (p) { return p.tool === 'actualizar_crm'; })) finalTxt += ' y actualicé el CRM';
    finalTxt += '.';
  } else {
    finalTxt = 'Ejecuté el plan solicitado con las herramientas disponibles.';
  }

  return { pasos: pasos, final: finalTxt, plan: plan };
}

/* ===================== Interfaz ===================== */
const $ = function (id) { return document.getElementById(id); };

const EJEMPLOS = [
  'busca el pedido 114 y avisa al cliente por Telegram',
  'consulta el pedido 205, actualiza el CRM y resume',
  'busca la orden 331 y hazme un resumen del estado',
  'avisa por Telegram al cliente del pedido 114'
];

const ICONO = { razonar: '💭', tool: '⚙️', resultado: '📤' };

function pintarHerramientas() {
  const ul = $('listaTools');
  ul.innerHTML = '';
  HERRAMIENTAS.forEach(function (h) {
    const li = document.createElement('li');
    li.innerHTML = '<span class="tool-nombre">' + h.nombre + '()</span>' +
      '<span class="tool-desc">' + h.desc + '</span>';
    ul.appendChild(li);
  });
}

function pintarEjemplos() {
  const sel = $('selectorEjemplo');
  sel.innerHTML = '';
  EJEMPLOS.forEach(function (e) {
    const op = document.createElement('option');
    op.value = e; op.textContent = e;
    sel.appendChild(op);
  });
}

function nodoPaso(paso, indice) {
  const div = document.createElement('div');
  div.className = 'paso paso-' + paso.tipo;
  div.innerHTML =
    '<div class="paso-cabecera"><span class="paso-num">' + indice + '</span>' +
    (ICONO[paso.tipo] || '•') + ' ' + escapar(paso.titulo) + '</div>' +
    '<div class="paso-cuerpo">' + resaltar(escapar(paso.cuerpo)) + '</div>';
  return div;
}

function escapar(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function resaltar(s) {
  // resalta llamadas tipo nombre_tool({...}) como código
  return s.replace(/([a-z_]+\([^)]*\))/g, '<code>$1</code>');
}

let ejecutando = false;

function limpiarTraza() {
  $('traza').innerHTML = '<div class="traza-vacia">La traza aparecerá aquí al ejecutar una instrucción.</div>';
  $('contadorPasos').textContent = '0 pasos';
  $('resultadoFinal').hidden = true;
}

function dormir(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function ejecutar(instantaneo) {
  if (ejecutando) return;
  const instr = $('entradaInstruccion').value.trim();
  if (!instr) { return; }

  ejecutando = true;
  $('btnEjecutar').disabled = true;
  const cont = $('traza');
  cont.innerHTML = '';
  $('resultadoFinal').hidden = true;

  const { pasos, final } = ejecutarPlan(instr);

  for (let i = 0; i < pasos.length; i++) {
    cont.appendChild(nodoPaso(pasos[i], i + 1));
    $('contadorPasos').textContent = (i + 1) + ' paso' + (i === 0 ? '' : 's');
    cont.scrollTop = cont.scrollHeight;
    if (!instantaneo) await dormir(650);
  }

  $('textoResultado').textContent = final;
  $('resultadoFinal').hidden = false;
  $('btnEjecutar').disabled = false;
  ejecutando = false;
}

/* ---------- Inicialización ---------- */
function iniciar() {
  pintarHerramientas();
  pintarEjemplos();
  $('entradaInstruccion').value = EJEMPLOS[0];

  $('selectorEjemplo').addEventListener('change', function (e) {
    $('entradaInstruccion').value = e.target.value;
  });
  $('btnEjecutar').addEventListener('click', function () { ejecutar(false); });
  $('btnLimpiar').addEventListener('click', limpiarTraza);
  $('entradaInstruccion').addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') ejecutar(false);
  });

  // Deep-link: ?q=instruccion y &instant=1 (traza completa sin delays, útil para capturas).
  let q = null, instant = false;
  try {
    const p = new URLSearchParams(window.location.search);
    q = (p.get('q') || '').trim();
    instant = p.get('instant') === '1';
  } catch (e) { q = null; }

  if (q) { $('entradaInstruccion').value = q; ejecutar(instant); }
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', iniciar);
}

/* Exporta el núcleo para pruebas en Node (check.js) sin romper el navegador. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PEDIDOS, HERRAMIENTAS, planificar, ejecutarPlan,
    toolBuscarEnSheet, toolEnviarTelegram, toolActualizarCrm, toolResumir
  };
}
