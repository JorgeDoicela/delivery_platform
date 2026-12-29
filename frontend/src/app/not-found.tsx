import Link from "next/link";

export default function RootNotFound() {
  return (
    <html lang="es">
      <body className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900 p-6 font-sans">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">404</h1>
          <p className="text-sm text-slate-600">
            La ruta solicitada no existe. / The requested route does not exist.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-slate-900 px-5 py-2.5 text-sm font-medium text-white"
          >
            Mesafy
          </Link>
        </div>
      </body>
    </html>
  );
}
