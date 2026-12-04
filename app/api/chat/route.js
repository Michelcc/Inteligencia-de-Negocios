import { db } from "../../../lib/db";
import { responder } from "../../../lib/responder";

export const dynamic = "force-dynamic";

export async function POST(request) {
  let mensaje = "";
  try {
    const cuerpo = await request.json();
    mensaje = cuerpo.mensaje;
  } catch {
    return Response.json({ respuesta: "No pude leer la pregunta." }, { status: 400 });
  }
  try {
    const respuesta = await responder(db(), mensaje);
    return Response.json({ respuesta });
  } catch (error) {
    return Response.json({ respuesta: "La base no respondió. Reintenta en unos segundos." }, { status: 500 });
  }
}
