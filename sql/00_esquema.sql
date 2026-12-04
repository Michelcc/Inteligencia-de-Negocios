DROP TABLE IF EXISTS comprobantes;
CREATE TABLE comprobantes (
  comprobante text PRIMARY KEY,
  cliente_id text NOT NULL,
  proyecto_id text NOT NULL,
  tipo_servicio text NOT NULL,
  mes_emision char(7) NOT NULL,
  mes_pago char(7),
  importe numeric(14,2) NOT NULL,
  cobrado numeric(14,2) NOT NULL,
  saldo numeric(14,2) NOT NULL,
  dias_pago integer NOT NULL,
  dias_retraso integer NOT NULL,
  mora smallint NOT NULL,
  probabilidad numeric(8,4) NOT NULL,
  nivel_riesgo text NOT NULL,
  plazo_dias integer NOT NULL,
  historial_mora_pct numeric(8,2) NOT NULL
);
CREATE INDEX comprobantes_servicio_idx ON comprobantes (tipo_servicio);
CREATE INDEX comprobantes_nivel_idx ON comprobantes (nivel_riesgo);
CREATE INDEX comprobantes_proyecto_idx ON comprobantes (proyecto_id);