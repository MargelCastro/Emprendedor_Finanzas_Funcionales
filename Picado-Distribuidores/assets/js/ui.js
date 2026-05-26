const SESSION_KEY = 'picado_user_session';
const THEME_KEY = 'picado_theme_mode';

const VIEW_TITLES = {
  dashboard: 'Dashboard',
  inventario: 'Inventario',
  ventas: 'Ventas',
  clientes: 'Clientes',
  fiados: 'Fiados',
  abonos: 'Abonos',
  reportes: 'Reportes',
  alertas: 'Alertas',
  usuarios: 'Usuarios',
  configuracion: 'Configuracion'
};

const DASHBOARD_MOCK = {
  ventasDia: '$ 3,450',
  utilidadDia: '$ 1,120',
  fiadosPendientes: '$ 860',
  porVencer: '4 productos'
};
let connectionListenersBound = false;

function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  } catch (error) {
    console.error('No se pudo leer la sesion:', error);
    return null;
  }
}

async function loadComponent(relativePath) {
  const response = await fetch(relativePath, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Error cargando componente: ${relativePath}`);
  }

  return response.text();
}

async function mountComponent(containerId, filePath) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = await loadComponent(filePath);
}

function setHeaderTitle() {
  const titleNode = document.getElementById('headerTitle');
  if (!titleNode) return;

  const view = document.body.dataset.view || 'dashboard';
  titleNode.textContent = VIEW_TITLES[view] || 'Picado Distribuidores';
}

function setActiveUserName() {
  const userNode = document.getElementById('activeUserName');
  if (!userNode) return;

  const session = getSession();
  userNode.textContent = session?.nombre || session?.usuario || 'Usuario';
}

function updateConnectionBadges() {
  const badges = document.querySelectorAll('[data-connection-indicator]');
  const online = navigator.onLine;

  badges.forEach((badge) => {
    badge.className = `inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium border ${
      online
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-600/40 dark:bg-emerald-500/10 dark:text-emerald-300'
        : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-600/40 dark:bg-amber-500/10 dark:text-amber-300'
    }`;

    badge.innerHTML = `<span class="h-1.5 w-1.5 rounded-full ${online ? 'bg-emerald-500' : 'bg-amber-500'}"></span>${
      online ? 'Online' : 'Offline'
    }`;
  });
}

function setTheme(mode) {
  const isDark = mode === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
}

function setupThemeToggle() {
  const button = document.getElementById('themeToggle');
  if (!button) return;

  button.addEventListener('click', () => {
    const nextMode = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    setTheme(nextMode);
  });
}

function setupMenu() {
  const menu = document.getElementById('sideMenu');
  const overlay = document.getElementById('menuOverlay');
  const openButton = document.getElementById('menuToggle');
  const closeButton = document.getElementById('menuClose');
  if (!menu || !overlay || !openButton || !closeButton) return;

  const openMenu = () => {
    menu.classList.remove('-translate-x-full');
    overlay.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  };

  const closeMenu = () => {
    menu.classList.add('-translate-x-full');
    overlay.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  };

  openButton.addEventListener('click', openMenu);
  closeButton.addEventListener('click', closeMenu);
  overlay.addEventListener('click', closeMenu);

  menu.querySelectorAll('a[data-turbo="true"]').forEach((link) => {
    link.addEventListener('click', closeMenu);
  });
}

function setupLogout() {
  const logoutButton = document.getElementById('logoutButton');
  if (!logoutButton) return;

  logoutButton.addEventListener('click', () => {
    localStorage.removeItem(SESSION_KEY);
    window.location.href = '../Docs/index.html';
  });
}

function setCurrentMenuItem() {
  const currentPath = window.location.pathname.split('/').pop();
  const links = document.querySelectorAll('.menu-link');

  links.forEach((link) => {
    link.className = 'menu-link block rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800';
    const href = link.getAttribute('href') || '';
    if (href.endsWith(currentPath)) {
      link.className = 'menu-link block rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300';
    }
  });
}

function setDashboardData() {
  if (document.body.dataset.view !== 'dashboard') return;

  const sales = document.getElementById('metricSalesDay');
  const profit = document.getElementById('metricProfitDay');
  const debts = document.getElementById('metricDebtsPending');
  const alerts = document.getElementById('metricExpiringProducts');

  if (sales) sales.textContent = DASHBOARD_MOCK.ventasDia;
  if (profit) profit.textContent = DASHBOARD_MOCK.utilidadDia;
  if (debts) debts.textContent = DASHBOARD_MOCK.fiadosPendientes;
  if (alerts) alerts.textContent = DASHBOARD_MOCK.porVencer;
}

export async function initPrivateView() {
  try {
    await mountComponent('menuMount', '../components/menu.html');
    await mountComponent('headerMount', '../components/header.html');
    await mountComponent('toastMount', '../components/toast.html');

    setHeaderTitle();
    setActiveUserName();
    setCurrentMenuItem();
    setupThemeToggle();
    setupMenu();
    setupLogout();
    setDashboardData();
    updateConnectionBadges();

    if (!connectionListenersBound) {
      window.addEventListener('online', updateConnectionBadges);
      window.addEventListener('offline', updateConnectionBadges);
      connectionListenersBound = true;
    }
  } catch (error) {
    console.error(error);
  }
}
