import { initTurboDefaults, isLoginRoute, isProtectedRoute } from './router.js';

const SESSION_KEY = 'picado_user_session';
const THEME_KEY = 'picado_theme_mode';

const DEMO_USERS = [
  { usuario: 'admin', password: 'Admin@123', nombre: 'Administrador', rol: 'admin' },
  { usuario: 'vendedor', password: 'Vendedor@123', nombre: 'Vendedor Ruta', rol: 'vendedor' },
  { usuario: 'ayudante', password: 'Ayudante@123', nombre: 'Ayudante Ruta', rol: 'ayudante' }
];
let connectionListenersBound = false;

function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch (error) {
    console.error('No se pudo leer la sesion:', error);
    return null;
  }
}

function setTheme(mode) {
  const isDark = mode === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
}

function bootstrapTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(saved || (prefersDark ? 'dark' : 'light'));
}

function updateConnectionBadge() {
  const badges = [];
  const loginBadge = document.getElementById('connectionBadge');
  if (loginBadge) badges.push(loginBadge);
  document.querySelectorAll('[data-connection-indicator]').forEach((badge) => badges.push(badge));

  const online = navigator.onLine;
  badges.forEach((badge) => {
    badge.className = `inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium border ${
      online
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-600/40 dark:bg-emerald-500/10 dark:text-emerald-300'
        : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-600/40 dark:bg-amber-500/10 dark:text-amber-300'
    }`;
    badge.innerHTML = `<span class="h-1.5 w-1.5 rounded-full ${online ? 'bg-emerald-500' : 'bg-amber-500'}"></span>${
      online ? 'Online' : 'Offline'
    }`;
  });
}

function setupConnectionListeners() {
  updateConnectionBadge();
  if (connectionListenersBound) return;

  window.addEventListener('online', updateConnectionBadge);
  window.addEventListener('offline', updateConnectionBadge);
  connectionListenersBound = true;
}

function setupThemeToggle() {
  const button = document.getElementById('themeToggle');
  if (!button) return;
  if (button.dataset.bound === 'true') return;

  button.addEventListener('click', () => {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    setTheme(next);
  });
  button.dataset.bound = 'true';
}

function findDemoUser(usuario, password) {
  return DEMO_USERS.find((user) => user.usuario === usuario && user.password === password) || null;
}

function setupLogin() {
  const form = document.getElementById('loginForm');
  const errorBox = document.getElementById('loginError');
  if (!form || !errorBox) return;
  if (form.dataset.bound === 'true') return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const formData = new FormData(form);
    const usuario = String(formData.get('usuario') || '').trim();
    const password = String(formData.get('password') || '').trim();

    if (!usuario || !password) {
      errorBox.textContent = 'Ingresa usuario y contrasena para continuar.';
      errorBox.classList.remove('hidden');
      return;
    }

    const demoUser = findDemoUser(usuario, password);
    if (!demoUser) {
      errorBox.textContent = 'Credenciales invalidas. Verifica usuario y contrasena.';
      errorBox.classList.remove('hidden');
      return;
    }

    const session = {
      token: `temp_${Date.now()}`,
      nombre: demoUser.nombre,
      usuario: demoUser.usuario,
      rol: demoUser.rol
    };

    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    errorBox.classList.add('hidden');

    if (window.Turbo) {
      window.Turbo.visit('../views/dashboard.html');
      return;
    }

    window.location.href = '../views/dashboard.html';
  });
  form.dataset.bound = 'true';
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  navigator.serviceWorker.register('../pwa/service-worker.js').catch((error) => {
    console.error('No se pudo registrar el Service Worker:', error);
  });
}

function redirectTo(path) {
  if (window.Turbo) {
    window.Turbo.visit(path);
    return;
  }

  window.location.href = path;
}

async function protectAndLoadPrivateView() {
  const session = getSession();
  const protectedRoute = isProtectedRoute(window.location.pathname);

  if (protectedRoute && !session) {
    redirectTo('../Docs/index.html');
    return false;
  }

  if (isLoginRoute(window.location.pathname) && session) {
    redirectTo('../views/dashboard.html');
    return false;
  }

  if (protectedRoute) {
    const { initPrivateView } = await import('./ui.js');
    await initPrivateView();
  }

  return true;
}

async function initializePage() {
  initTurboDefaults();
  bootstrapTheme();
  setupThemeToggle();
  setupConnectionListeners();
  registerServiceWorker();

  const canContinue = await protectAndLoadPrivateView();
  if (!canContinue) return;

  setupLogin();
  await initializeViewModules();
}

async function initializeViewModules() {
  const currentView = document.body.dataset.view;
  if (!currentView) return;

  if (currentView === 'inventario') {
    const { initInventoryPage } = await import('./inventory.js');
    initInventoryPage();
  }
}

document.addEventListener('turbo:load', initializePage);
