const PROTECTED_ROUTES = [
  '/views/dashboard.html',
  '/views/inventario.html',
  '/views/ventas.html',
  '/views/clientes.html',
  '/views/fiados.html',
  '/views/abonos.html',
  '/views/reportes.html',
  '/views/alertas.html',
  '/views/usuarios.html',
  '/views/configuracion.html'
];

export function isProtectedRoute(pathname = window.location.pathname) {
  return PROTECTED_ROUTES.some((route) => pathname.endsWith(route));
}

export function isLoginRoute(pathname = window.location.pathname) {
  return pathname.endsWith('/Docs/index.html') || pathname.endsWith('/Docs/');
}

export function initTurboDefaults() {
  document.documentElement.setAttribute('data-turbo-preview', 'false');
}