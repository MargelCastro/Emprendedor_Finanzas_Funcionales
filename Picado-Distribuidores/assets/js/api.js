const APPS_SCRIPT_URL_KEY = 'picado_apps_script_url';

export function getAppsScriptUrl() {
  const saved = localStorage.getItem(APPS_SCRIPT_URL_KEY);
  return saved ? saved.trim() : '';
}

export function setAppsScriptUrl(url) {
  const clean = String(url || '').trim();
  if (!clean) {
    localStorage.removeItem(APPS_SCRIPT_URL_KEY);
    return;
  }

  localStorage.setItem(APPS_SCRIPT_URL_KEY, clean);
}

export async function request(action, payload = {}, options = {}) {
  const endpoint = getAppsScriptUrl();
  if (!endpoint) {
    const error = new Error('No hay URL de Apps Script configurada.');
    error.code = 'MISSING_APPS_SCRIPT_URL';
    throw error;
  }

  if (!navigator.onLine && !options.allowOffline) {
    const error = new Error('No hay conexion a internet.');
    error.code = 'OFFLINE';
    throw error;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8'
    },
    body: JSON.stringify({ action, payload })
  });

  if (!response.ok) {
    throw new Error(`Error de red (${response.status}).`);
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw new Error('La respuesta del servidor no es JSON valido.');
  }

  if (!data.success) {
    throw new Error(data.error || 'El servidor no pudo procesar la solicitud.');
  }

  return data;
}