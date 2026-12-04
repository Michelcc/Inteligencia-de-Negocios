"use client";

import { useEffect, useMemo, useState } from "react";

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const SUGERENCIAS = [
  "¿Cuánto saldo queda y cuál es la mora?",
  "Compara Software y Consultoría",
  "¿Qué proyectos debo seguir primero?",
  "¿A quién llamar en la banda alta?",
  "Evalúa un software de importe 12000, plazo 60, antigüedad 12 e historial 70",
];

function num(v) { return Number(v || 0); }
function soles(v) {
  return "S/ " + num(v).toLocaleString("es-PE", { maximumFractionDigits: 0 });
}
function soles2(v) {
  return "S/ " + num(v).toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function pct(v) {
  return num(v).toLocaleString("es-PE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " %";
}

export default function Pagina() {
  const [catalogo, setCatalogo] = useState([]);
  const [registros, setRegistros] = useState([]);
  const [servicio, setServicio] = useState("Todos");
  const [cliente, setCliente] = useState("Todos");
  const [proyecto, setProyecto] = useState("Todos");
  const [nivel, setNivel] = useState("Todos");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [mensajes, setMensajes] = useState([
    { rol: "asistente", texto: "Puedo leer la cartera en Neon y estimar la mora de un comprobante nuevo con la regresión logística del examen. Pregunta por el saldo, un proyecto o pide una evaluación." },
  ]);
  const [borrador, setBorrador] = useState("");
  const [pensando, setPensando] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams({ servicio, cliente, proyecto, nivel });
    setCargando(true);
    fetch("/api/cartera?" + params.toString())
      .then((r) => r.json())
      .then((data) => {
        setRegistros(data.registros || []);
        if (data.catalogo) setCatalogo(data.catalogo);
        setError("");
      })
      .catch(() => setError("No pude leer la cartera."))
      .finally(() => setCargando(false));
  }, [servicio, cliente, proyecto, nivel]);

  const clientes = useMemo(() => [...new Set(catalogo.filter((r) => servicio === "Todos" || r.tipo_servicio === servicio).map((r) => r.cliente_id))].sort(), [catalogo, servicio]);
  const proyectos = useMemo(() => [...new Set(catalogo.filter((r) => (servicio === "Todos" || r.tipo_servicio === servicio) && (cliente === "Todos" || r.cliente_id === cliente)).map((r) => r.proyecto_id))].sort(), [catalogo, servicio, cliente]);
  const resumen = useMemo(() => resumir(registros), [registros]);

  async function enviar(texto) {
    const pregunta = (texto || borrador).trim();
    if (!pregunta || pensando) return;
    setBorrador("");
    setMensajes((m) => [...m, { rol: "usuario", texto: pregunta }]);
    setPensando(true);
    try {
      const respuesta = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensaje: pregunta }),
      });
      const data = await respuesta.json();
      setMensajes((m) => [...m, { rol: "asistente", texto: data.respuesta }]);
    } catch {
      setMensajes((m) => [...m, { rol: "asistente", texto: "No pude consultar la base en este momento." }]);
    } finally {
      setPensando(false);
    }
  }

  return (
    <>
      <header className="top">
        <h1>EDHEC · Cobranza y riesgo de mora</h1>
        <p>Página de COORPORACION EDHEC S.A.C. (WONKUP). La cartera vive en Neon y el asistente aplica la regresión logística para decidir el seguimiento.</p>
        <div className="aviso">Datos demostrativos · corte 31/12/2025 · 320 comprobantes</div>
      </header>
      <main className="layout">
        <section>
          <div className="filtros">
            <Filtro etiqueta="Servicio" valor={servicio} opciones={["Todos", "Consultoría", "Software"]} alCambiar={(v) => { setServicio(v); setCliente("Todos"); setProyecto("Todos"); }} />
            <Filtro etiqueta="Cliente" valor={cliente} opciones={["Todos", ...clientes]} alCambiar={(v) => { setCliente(v); setProyecto("Todos"); }} />
            <Filtro etiqueta="Proyecto" valor={proyecto} opciones={["Todos", ...proyectos]} alCambiar={setProyecto} />
            <Filtro etiqueta="Riesgo" valor={nivel} opciones={["Todos", "Alto", "Medio", "Bajo"]} alCambiar={setNivel} />
          </div>
          {error && <p className="estado">{error}</p>}
          {cargando && <p className="estado">Leyendo Neon…</p>}
          {!cargando && !error && (
            <>
              <div className="kpis">
                <Kpi color="var(--azul)" valor={soles(resumen.fac)} titulo="Facturación" detalle={`${resumen.n} comprobantes`} />
                <Kpi color="var(--turquesa)" valor={soles(resumen.cob)} titulo="Cobrado al corte" detalle={resumen.fac ? pct(resumen.cob / resumen.fac * 100) + " de lo emitido" : ""} />
                <Kpi color="var(--naranja)" valor={soles(resumen.sal)} titulo="Saldo pendiente" detalle={resumen.fac ? pct(resumen.sal / resumen.fac * 100) + " de la facturación" : ""} />
                <Kpi color="var(--rojo)" valor={pct(resumen.mora * 100)} titulo="Mora mayor a 15 días" detalle={`${resumen.moraN} comprobantes`} />
                <Kpi color="var(--azul)" valor={resumen.fac ? (resumen.dso / resumen.fac).toLocaleString("es-PE", { maximumFractionDigits: 1 }) + " días" : "—"} titulo="DSO ponderado" detalle="Días de pago por importe" />
                <Kpi color="var(--rojo)" valor={soles(resumen.alto)} titulo="Monto en riesgo alto" detalle={`${resumen.altoN} comprobantes`} />
              </div>
              <div className="historia">
                <article>
                  <h2 style={{ color: "var(--azul)" }}>Qué sucede</h2>
                  <p>En este filtro se emitieron {soles2(resumen.fac)}. Al cierre quedaban {soles2(resumen.sal)} y la mora es {pct(resumen.mora * 100)}.</p>
                </article>
                <article>
                  <h2 style={{ color: "var(--turquesa)" }}>Por qué sucede</h2>
                  <p>{resumen.porque}</p>
                </article>
                <article>
                  <h2 style={{ color: "var(--naranja)" }}>Qué hacer</h2>
                  <p>{resumen.hacer}</p>
                </article>
              </div>
              <div className="graficos">
                <div className="panel">
                  <h3>Facturación y cobros</h3>
                  <p className="sub">Azul: emitido en el mes. Verde: cobrado en ese mes.</p>
                  <BarrasMes registros={registros} />
                </div>
                <div className="panel">
                  <h3>Saldo por proyecto</h3>
                  <p className="sub">Seis encargos con más saldo dentro del filtro.</p>
                  <BarrasProyecto registros={registros} />
                </div>
              </div>
              <div className="panel tabla">
                <h3>Cola de seguimiento</h3>
                <p className="sub">Doce comprobantes del filtro, ordenados por probabilidad. La acción la confirma una persona.</p>
                <table>
                  <thead>
                    <tr>
                      <th>Comprobante</th><th>Proyecto</th><th>Servicio</th><th>Saldo</th><th>Probabilidad</th><th>Banda</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registros.slice(0, 12).map((r) => (
                      <tr key={r.comprobante}>
                        <td>{r.comprobante}</td>
                        <td>{r.proyecto_id}</td>
                        <td>{r.tipo_servicio}</td>
                        <td>{soles2(r.saldo)}</td>
                        <td>{pct(num(r.probabilidad) * 100)}</td>
                        <td><span className={"tag " + r.nivel_riesgo}>{r.nivel_riesgo}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
        <aside className="chat">
          <header>
            <h2>Asistente de cobranza</h2>
            <p>Consulta la base y estima el riesgo de un comprobante al emitirlo.</p>
          </header>
          <div className="chips">
            {SUGERENCIAS.map((s) => <button key={s} type="button" onClick={() => enviar(s)}>{s}</button>)}
          </div>
          <div className="mensajes">
            {mensajes.map((m, i) => <div key={i} className={"burbuja " + m.rol}>{m.texto}</div>)}
            {pensando && <div className="burbuja asistente">Consultando la cartera…</div>}
          </div>
          <form className="composer" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
            <input value={borrador} onChange={(e) => setBorrador(e.target.value)} placeholder="Pregunta o evalúa un comprobante" aria-label="Pregunta para el asistente" />
            <button className="enviar" type="submit">Enviar</button>
          </form>
        </aside>
      </main>
    </>
  );
}

function Filtro({ etiqueta, valor, opciones, alCambiar }) {
  return (
    <label>{etiqueta}
      <select value={valor} onChange={(e) => alCambiar(e.target.value)}>
        {opciones.map((op) => <option key={op}>{op}</option>)}
      </select>
    </label>
  );
}
function Kpi({ color, valor, titulo, detalle }) {
  return (
    <article className="kpi">
      <b style={{ color }}>{valor}</b>
      <span style={{ color: "var(--tinta)", fontWeight: 700 }}>{titulo}</span>
      <span>{detalle}</span>
    </article>
  );
}
function resumir(registros) {
  const fac = registros.reduce((s, r) => s + num(r.importe), 0);
  const cob = registros.reduce((s, r) => s + num(r.cobrado), 0);
  const sal = registros.reduce((s, r) => s + num(r.saldo), 0);
  const moraN = registros.filter((r) => num(r.mora) === 1).length;
  const dso = registros.reduce((s, r) => s + num(r.dias_pago) * num(r.importe), 0);
  const alto = registros.filter((r) => r.nivel_riesgo === "Alto");
  const soft = registros.filter((r) => r.tipo_servicio === "Software");
  const cons = registros.filter((r) => r.tipo_servicio === "Consultoría");
  const tasa = (arr) => arr.length ? arr.filter((r) => num(r.mora) === 1).length / arr.length : 0;
  let porque = "El importe, por sí solo, casi no explica el atraso. Manda el historial del cliente; el plazo y Software empujan el riesgo.";
  if (soft.length && cons.length) porque = `Software muestra mora de ${pct(tasa(soft) * 100)} y Consultoría de ${pct(tasa(cons) * 100)}. ${porque}`;
  const hacer = alto.length
    ? `Hay ${alto.length} comprobantes en banda alta, por ${soles2(alto.reduce((s, r) => s + num(r.importe), 0))}. Confirmar el documento y seguir en 48 horas.`
    : "No hay banda alta en este filtro. Mantén el ciclo ordinario y revisa igual el saldo del proyecto.";
  return { n: registros.length, fac, cob, sal, mora: registros.length ? moraN / registros.length : 0, moraN, dso, alto: alto.reduce((s, r) => s + num(r.importe), 0), altoN: alto.length, porque, hacer };
}
function BarrasMes({ registros }) {
  const series = MESES.map((nombre, i) => {
    const key = `2025-${String(i + 1).padStart(2, "0")}`;
    return {
      nombre,
      fac: registros.filter((r) => r.mes_emision === key).reduce((s, r) => s + num(r.importe), 0),
      cob: registros.filter((r) => r.mes_pago === key).reduce((s, r) => s + num(r.cobrado), 0),
    };
  });
  const max = Math.max(...series.flatMap((s) => [s.fac, s.cob]), 1);
  const w = 640, h = 240, left = 36, top = 10, bottom = 24;
  const innerW = w - left - 8, innerH = h - top - bottom, gap = innerW / series.length;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Facturación y cobros por mes">
      {series.map((s, i) => {
        const x = left + i * gap + 4;
        const bw = gap / 2 - 6;
        return (
          <g key={s.nombre}>
            <rect x={x} y={top + innerH - (s.fac / max) * innerH} width={bw} height={(s.fac / max) * innerH} rx="2" fill="#134A76" />
            <rect x={x + bw + 2} y={top + innerH - (s.cob / max) * innerH} width={bw} height={(s.cob / max) * innerH} rx="2" fill="#0E8E96" />
            <text x={x + bw} y={h - 6} textAnchor="middle" fontSize="11" fill="#5C7388">{s.nombre}</text>
          </g>
        );
      })}
    </svg>
  );
}
function BarrasProyecto({ registros }) {
  const mapa = new Map();
  registros.forEach((r) => mapa.set(r.proyecto_id, (mapa.get(r.proyecto_id) || 0) + num(r.saldo)));
  const top = [...mapa.entries()].filter((d) => d[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).reverse();
  const max = Math.max(...top.map((d) => d[1]), 1);
  return (
    <svg viewBox="0 0 420 240" role="img" aria-label="Saldo por proyecto">
      {top.map((d, i) => (
        <g key={d[0]}>
          <text x="4" y={28 + i * 36} fontSize="13" fontWeight="700" fill="#17324C">{d[0]}</text>
          <rect x="72" y={14 + i * 36} width={(d[1] / max) * 210} height="18" rx="3" fill="#0E8E96" />
          <text x="290" y={28 + i * 36} fontSize="12" fill="#17324C">{soles(d[1])}</text>
        </g>
      ))}
      {!top.length && <text x="12" y="32" fill="#17324C">Sin saldo en este filtro.</text>}
    </svg>
  );
}
