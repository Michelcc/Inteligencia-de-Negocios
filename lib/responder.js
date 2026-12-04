import { puntuar } from "./modelo";

function n(v) {
  return Number(v || 0);
}
function soles(v) {
  return "S/ " + n(v).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function pct(v) {
  return (n(v) * 100).toLocaleString("es-PE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " %";
}
function numeroEn(texto, etiquetas) {
  const fuente = texto.replace(/\s/g, " ");
  for (const etiqueta of etiquetas) {
    const re = new RegExp(etiqueta + "\\D{0,12}(\\d+(?:[.,]\\d+)?)", "i");
    const m = fuente.match(re);
    if (m) return Number(m[1].replace(",", "."));
  }
  return null;
}

export async function responder(sql, textoOriginal) {
  const texto = String(textoOriginal || "").trim();
  const t = texto.toLowerCase();
  if (!texto) return "Escribe una pregunta sobre la cartera o pide evaluar un comprobante.";

  const quiereEvaluar = /evalu|clasific|probabil|score|puntua|riesgo de este|nuevo comprobante|simula/.test(t);
  if (quiereEvaluar) {
    const importe = numeroEn(t, ["importe", "monto", "s/", "s/."]);
    const plazo = numeroEn(t, ["plazo"]);
    const antiguedad = numeroEn(t, ["antiguedad", "antigüedad"]);
    const historial = numeroEn(t, ["historial", "mora historica", "mora histórica"]);
    const software = /software/.test(t);
    const consultoria = /consultor/.test(t);
    const faltan = [];
    if (importe === null) faltan.push("importe");
    if (plazo === null) faltan.push("plazo en días");
    if (antiguedad === null) faltan.push("antigüedad del cliente en meses");
    if (historial === null) faltan.push("historial de mora en porcentaje");
    if (!software && !consultoria) faltan.push("tipo de servicio (Software o Consultoría)");
    if (faltan.length) {
      return `Para estimar la mora me faltan: ${faltan.join(", ")}. Ejemplo: evalúa un software de importe 12000, plazo 60, antigüedad 12 e historial 70.`;
    }
    const resultado = puntuar({ importe, plazo, antiguedad, historial, software });
    return `La probabilidad estimada de pagar con más de 15 días de atraso es ${pct(resultado.probabilidad)}. La banda es ${resultado.nivel}. ${resultado.accion} Esta salida usa el mismo modelo del examen (regresión logística) y no reemplaza la revisión del comprobante.`;
  }

  const cli = texto.toUpperCase().match(/CLI-\d{2}/);
  const pry = texto.toUpperCase().match(/PRY-\d{2}/);
  if (cli || pry) {
    const filas = cli
      ? await sql`SELECT cliente_id, proyecto_id, count(*)::int n, sum(importe) fac, sum(saldo) sal, avg(mora) mora FROM comprobantes WHERE cliente_id = ${cli[0]} GROUP BY cliente_id, proyecto_id ORDER BY sum(saldo) DESC`
      : await sql`SELECT cliente_id, proyecto_id, count(*)::int n, sum(importe) fac, sum(saldo) sal, avg(mora) mora FROM comprobantes WHERE proyecto_id = ${pry[0]} GROUP BY cliente_id, proyecto_id`;
    if (!filas.length) return "No encuentro ese código en la cartera demostrativa.";
    const totalSaldo = filas.reduce((s, r) => s + n(r.saldo), 0);
    const totalN = filas.reduce((s, r) => s + n(r.n), 0);
    const detalle = filas
      .slice(0, 4)
      .map((r) => `${r.proyecto_id} (${r.cliente_id}): ${soles(r.saldo)} de saldo y mora ${pct(r.mora)}`)
      .join(". ");
    return `${cli ? cli[0] : pry[0]} tiene ${totalN} comprobantes y ${soles(totalSaldo)} pendientes al 31/12/2025. ${detalle}.`;
  }

  if (/proyecto|prioriz|concentra|saldo mayor|dónde|donde/.test(t)) {
    const filas = await sql`SELECT proyecto_id, cliente_id, tipo_servicio, sum(saldo) saldo, avg(mora) mora FROM comprobantes GROUP BY proyecto_id, cliente_id, tipo_servicio ORDER BY sum(saldo) DESC LIMIT 3`;
    const lista = filas.map((r, i) => `${i + 1}. ${r.proyecto_id} de ${r.cliente_id} (${r.tipo_servicio}), saldo ${soles(r.saldo)}, mora ${pct(r.mora)}`).join(" ");
    return `Los tres proyectos con más saldo al corte son: ${lista}. Empieza por esos encargos y, dentro de cada uno, por la banda alta.`;
  }

  if (/software|consultor/.test(t) && /compar|versus|vs|diferenc|línea|linea|servicio/.test(t) || (/software/.test(t) && /consultor/.test(t))) {
    const filas = await sql`SELECT tipo_servicio, count(*)::int n, sum(importe) fac, sum(saldo) sal, avg(mora) mora FROM comprobantes GROUP BY tipo_servicio ORDER BY tipo_servicio`;
    const textoFilas = filas.map((r) => `${r.tipo_servicio}: ${r.n} comprobantes, facturación ${soles(r.fac)}, saldo ${soles(r.sal)}, mora ${pct(r.mora)}`).join(". ");
    return `${textoFilas}. Software concentra la facturación y casi duplica la mora de Consultoría, así que el circuito preventivo empieza por esa línea.`;
  }

  if (/banda alta|riesgo alto|a quién|a quien|llamar|seguimiento|48/.test(t)) {
    const [fila] = await sql`SELECT count(*)::int n, sum(importe) monto, sum(saldo) saldo, avg(mora) mora FROM comprobantes WHERE nivel_riesgo = 'Alto'`;
    const abiertos = await sql`SELECT comprobante, proyecto_id, saldo, probabilidad FROM comprobantes WHERE nivel_riesgo = 'Alto' AND saldo > 0 ORDER BY probabilidad DESC LIMIT 5`;
    const lista = abiertos.map((r) => `${r.comprobante} (${r.proyecto_id}, saldo ${soles(r.saldo)}, ${pct(r.probabilidad)})`).join("; ");
    return `La banda alta tiene ${fila.n} comprobantes, ${soles(fila.monto)} emitidos y una mora observada de ${pct(fila.mora)}. Con saldo todavía abierto, los primeros de la cola son: ${lista}. La acción es confirmar el documento y hacer seguimiento en 48 horas.`;
  }

  const [tota] = await sql`SELECT count(*)::int n, sum(importe) fac, sum(cobrado) cob, sum(saldo) sal, avg(mora) mora, sum(dias_pago * importe) / nullif(sum(importe), 0) dso FROM comprobantes`;
  if (/dso|ciclo|días de pago|dias de pago/.test(t)) {
    return `El DSO ponderado de la cartera es ${n(tota.dso).toLocaleString("es-PE", { maximumFractionDigits: 1 })} días. La meta del piloto es 45 días.`;
  }
  if (/mora/.test(t)) {
    return `La mora mayor a 15 días es ${pct(tota.mora)}: afecta a ${Math.round(n(tota.mora) * n(tota.n))} de ${tota.n} comprobantes. La meta del piloto es llevarla a 30 %.`;
  }
  if (/cobr/.test(t) && !/saldo/.test(t)) {
    return `Al 31/12/2025 se habían cobrado ${soles(tota.cob)} de ${soles(tota.fac)} emitidos. La tasa de cobro es ${pct(n(tota.cob) / n(tota.fac))}.`;
  }
  return `En 2025 se emitieron ${soles(tota.fac)} en ${tota.n} comprobantes. Al cierre quedaban ${soles(tota.sal)} pendientes (${pct(n(tota.sal) / n(tota.fac))}) y la mora era ${pct(tota.mora)}. Puedo comparar líneas, listar proyectos, abrir un CLI o PRY, o evaluar un comprobante nuevo.`;
}
