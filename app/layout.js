import "./globals.css";

export const metadata = {
  title: "EDHEC · Cobranza y riesgo",
  description: "Tablero y asistente de cobranza de COORPORACION EDHEC S.A.C.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
