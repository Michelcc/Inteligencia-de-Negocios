import { db } from "../../../lib/db";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const servicio = searchParams.get("servicio") || "Todos";
  const cliente = searchParams.get("cliente") || "Todos";
  const proyecto = searchParams.get("proyecto") || "Todos";
  const nivel = searchParams.get("nivel") || "Todos";
  const sql = db();
  const registros = await sql`
    SELECT comprobante, cliente_id, proyecto_id, tipo_servicio, mes_emision, mes_pago,
           importe, cobrado, saldo, dias_pago, dias_retraso, mora, probabilidad,
           nivel_riesgo, plazo_dias, historial_mora_pct
    FROM comprobantes
    WHERE (${servicio} = 'Todos' OR tipo_servicio = ${servicio})
      AND (${cliente} = 'Todos' OR cliente_id = ${cliente})
      AND (${proyecto} = 'Todos' OR proyecto_id = ${proyecto})
      AND (${nivel} = 'Todos' OR nivel_riesgo = ${nivel})
    ORDER BY probabilidad DESC
  `;
  const catalogo = await sql`
    SELECT DISTINCT tipo_servicio, cliente_id, proyecto_id FROM comprobantes ORDER BY 1, 2, 3
  `;
  return Response.json({ registros, catalogo });
}
