import modelo from "./modelo.json";

function sigmoide(z) {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

export function puntuar({ importe, plazo, antiguedad, historial, software }) {
  const { medias, desviaciones, coeficientes } = modelo;
  const z = [importe, plazo, antiguedad, historial].map((v, i) => (v - medias[i]) / desviaciones[i]);
  const logit =
    coeficientes.intercepto +
    coeficientes.importe * z[0] +
    coeficientes.plazo * z[1] +
    coeficientes.antiguedad * z[2] +
    coeficientes.historial * z[3] +
    coeficientes.software * (software ? 1 : 0);
  const probabilidad = sigmoide(logit);
  const nivel = probabilidad >= 0.7 ? "Alto" : probabilidad >= 0.4 ? "Medio" : "Bajo";
  const accion =
    nivel === "Alto"
      ? "Confirmar que el comprobante sigue vigente y asignar seguimiento en 48 horas."
      : nivel === "Medio"
        ? "Programar un recordatorio antes del vencimiento y revisar el compromiso de pago."
        : "Mantener el ciclo ordinario de cobranza.";
  return { probabilidad, nivel, accion };
}

export function bandaDe(probabilidad) {
  if (probabilidad >= 0.7) return "Alto";
  if (probabilidad >= 0.4) return "Medio";
  return "Bajo";
}
