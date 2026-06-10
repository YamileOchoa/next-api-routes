import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Biblioteca Digital — Sistema de Gestión",
  description:
    "Gestiona autores y libros con búsqueda avanzada, filtros y estadísticas.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>
        <nav className="navbar">
          <a href="/" className="navbar-brand">
            📚 <span>Biblioteca</span>
          </a>
          <div className="navbar-links">
            <a href="/" className="nav-link">
              Dashboard
            </a>
            <a href="/books" className="nav-link">
              Libros
            </a>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
