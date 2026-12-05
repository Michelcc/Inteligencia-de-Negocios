# Encargo para Claude — cobranza EDHEC

Lee primero el informe `Informe_Tecnico_Examen_Final_EDHEC.docx`. Después usa solo los archivos de `datos/`. No inventes montos, clientes, métricas ni coeficientes. Si una cifra del código no coincide con el informe o con `datos/resultados.json`, manda la del informe y de ese JSON.

Los 320 comprobantes son una cartera demostrativa de 2025. No son estados financieros auditados de EDHEC.

## Qué tienes que construir

Una página web, con frontend y backend, para el seguimiento de cobranza de **COORPORACION EDHEC S.A.C. (WONKUP)**. El informe técnico y la presentación del examen ya existen: no los reescribas. Tu entrega es la aplicación que el informe describe.

La página tiene dos partes:

1. **Tablero de cobranza.** Al abrir, muestra la cartera completa. Debe dejar filtrar por tipo de servicio (Software o Consultoría), cliente, proyecto y banda de riesgo. Cada vista responde qué pasa, por qué pasa y qué acción concreta sigue. Incluye facturación, cobros, saldo, tasa de cobro, mora mayor a 15 días, días hasta el pago y DSO. Muestra la serie mensual, el saldo por proyecto y la cola de comprobantes ordenada por probabilidad de mora. Una opción debe dejar ver solo comprobantes con saldo pendiente.
2. **Asistente en la misma página.** Responde en español con datos de la cartera: resumen, comparación Software contra Consultoría, un cliente (`CLI-XX`), un proyecto (`PRY-XX`) y los comprobantes de banda alta. También puntúa un comprobante nuevo con la regresión logística del informe. Si faltan datos para puntuar, pide importe, plazo pactado, antigüedad del cliente, historial de mora y tipo de servicio, y da un ejemplo.

Al terminar, la aplicación tiene que poder publicarse. Si tienes Vercel y una base Postgres (Neon u otra), despliégala y deja la URL. La cadena de conexión va en una variable de entorno, nunca en el repositorio ni en el README.

## Caso

- Asignatura: Inteligencia de Negocios (ASUC00490), Universidad Continental.
- Docente: Mg. Max Alonzo Huamán.
- Equipo: Jhean Pier Julio Anco Porras, Michel Frederik Ccente Quispe, Marvin Usias Caldas Alanya.
- Empresa: COORPORACION EDHEC S.A.C. (WONKUP), RUC 20573897022, CIIU 7020 y 7110.
- Líneas: Consultoría y Software.
- Corte de la cartera: 31 de diciembre de 2025.
- Problema: la mora y el saldo inmovilizado. Software concentra más facturación y más mora que Consultoría. El modelo prioriza el seguimiento; una persona confirma que el comprobante existe, corresponde al proyecto, no está anulado y todavía tiene saldo.

## Cómo usar los datos

`datos/EFHEC_Datos.xlsx`, hoja `Datos`. Una fila es un comprobante. Columnas de trabajo:

- Comprobante, Código de cliente, Código de proyecto, Tipo de servicio
- Fecha de emisión, Fecha de vencimiento, Fecha de pago
- Importe de factura (S/), Plazo pactado (días), Antigüedad del cliente (meses), Historial de mora (%)
- Mora mayor a 15 días (0/1), Días de retraso, Días hasta el pago
- Cobrado al 31/12/2025 (S/), Saldo al 31/12/2025 (S/)

`datos/resultados.json` trae la calidad de los datos, los KPI, los coeficientes, el holdout, la validación cruzada, las líneas base y las tres bandas. Es la fuente numérica.

`datos/modelo/` trae el esquema estrella ya armado: dimensiones de cliente, proyecto, servicio, fecha y documento, y hechos de facturación, cobro y riesgo. Los hechos no se unen entre sí; se unen a las dimensiones.

`datos/comprobantes_priorizados.csv` es la cartera ya puntuada, lista para el tablero.

## Reglas del modelo que no debes cambiar

- Algoritmo: regresión logística L2. El intercepto no se penaliza. El escalado se ajusta solo con entrenamiento.
- Entradas conocidas al emitir: importe, plazo, antigüedad, historial de mora y tipo de servicio (Software = 1, Consultoría = 0).
- No uses como entrada la fecha de pago, los días de retraso, el saldo ni la etiqueta de mora. Eso es fuga de información.
- Etiqueta: mora mayor a 15 días.
- Las métricas del informe usan umbral 0,50. Las bandas de gestión son Bajo por debajo de 0,40, Medio desde 0,40 y Alto desde 0,70.
- Alto: confirmar el comprobante y hacer seguimiento en 48 horas. Medio: recordatorio antes del vencimiento. Bajo: ciclo ordinario.
- La regla «historial de mora mayor o igual a 40» puede ganar en F1 al corte fijo. La logística se mantiene por el AUC, las tres bandas y la lectura de los coeficientes. La regla queda como control del piloto.
- Medias y desviaciones del escalador, y los coeficientes, salen de `datos/resultados.json`. No los redondees de otra forma.

## Qué no hagas

- No subas contraseñas, archivos `.env` ni `node_modules`.
- No presentes la cartera como auditoría contable.
- No cambies el equipo, la empresa ni el corte de fechas.
