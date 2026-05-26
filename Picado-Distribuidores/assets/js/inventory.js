import { request, getAppsScriptUrl, setAppsScriptUrl } from './api.js';
import { savePendingRecord } from './storage.js';
import { bindAutoSyncInventory, syncPendingInventory } from './sync.js';

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCordobas(value) {
  const safe = Number.isFinite(value) ? value : 0;
  return `C$ ${safe.toFixed(2)}`;
}

function calculateValues({ precioCompra, porcentajeGanancia, cantidadComprada }) {
  const gananciaUnitaria = precioCompra * (porcentajeGanancia / 100);
  const gananciaTotal = gananciaUnitaria * cantidadComprada;
  const precioVentaSugerido = precioCompra + gananciaUnitaria;

  return {
    gananciaUnitaria,
    gananciaTotal,
    precioVentaSugerido
  };
}

function showFeedback(message, type = 'success') {
  const feedback = document.getElementById('inventoryFeedback');
  if (!feedback) return;

  feedback.className = `rounded-lg border px-3 py-2 text-sm ${
    type === 'success'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
      : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300'
  }`;
  feedback.textContent = message;
  feedback.classList.remove('hidden');
}

function updateCalculatedLabels() {
  const precioCompra = toNumber(document.getElementById('precioCompra')?.value);
  const porcentajeGanancia = toNumber(document.getElementById('porcentajeGanancia')?.value);
  const cantidadComprada = toNumber(document.getElementById('cantidadComprada')?.value);

  const metrics = calculateValues({ precioCompra, porcentajeGanancia, cantidadComprada });

  const gananciaUnitariaLabel = document.getElementById('gananciaUnitariaCordobas');
  const gananciaTotalLabel = document.getElementById('gananciaTotalCordobas');
  const precioVentaLabel = document.getElementById('precioVentaSugeridoCordobas');

  if (gananciaUnitariaLabel) {
    gananciaUnitariaLabel.textContent = formatCordobas(metrics.gananciaUnitaria);
  }

  if (gananciaTotalLabel) {
    gananciaTotalLabel.textContent = formatCordobas(metrics.gananciaTotal);
  }

  if (precioVentaLabel) {
    precioVentaLabel.textContent = formatCordobas(metrics.precioVentaSugerido);
  }

  return metrics;
}

function buildPayload(form, calculations) {
  const formData = new FormData(form);

  return {
    categoria_producto: String(formData.get('categoriaProducto') || '').trim(),
    marca: String(formData.get('marcaProducto') || '').trim(),
    cantidad_comprada: toNumber(formData.get('cantidadComprada')),
    precio_compra_unitario: toNumber(formData.get('precioCompra')),
    porcentaje_ganancia: toNumber(formData.get('porcentajeGanancia')),
    ganancia_unitaria_cordobas: calculations.gananciaUnitaria,
    ganancia_total_cordobas: calculations.gananciaTotal,
    precio_venta_sugerido_unitario: calculations.precioVentaSugerido,
    fecha_compra: String(formData.get('fechaCompra') || ''),
    fecha_vencimiento: String(formData.get('fechaVencimiento') || ''),
    moneda: 'NIO'
  };
}

function validatePayload(payload) {
  const requiredFields = [
    'categoria_producto',
    'marca',
    'cantidad_comprada',
    'precio_compra_unitario',
    'porcentaje_ganancia',
    'fecha_compra',
    'fecha_vencimiento'
  ];

  for (const field of requiredFields) {
    if (!payload[field] && payload[field] !== 0) {
      throw new Error('Completa todos los campos obligatorios del formulario.');
    }
  }

  if (payload.cantidad_comprada <= 0) {
    throw new Error('La cantidad comprada debe ser mayor a cero.');
  }

  if (payload.precio_compra_unitario < 0 || payload.porcentaje_ganancia < 0) {
    throw new Error('Precio y porcentaje de ganancia no pueden ser negativos.');
  }

  if (payload.fecha_vencimiento < payload.fecha_compra) {
    throw new Error('La fecha de vencimiento no puede ser menor que la fecha de compra.');
  }
}

async function submitInventoryForm(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const submitButton = document.getElementById('submitInventory');
  const calculations = updateCalculatedLabels();
  const payload = buildPayload(form, calculations);

  try {
    validatePayload(payload);
  } catch (error) {
    showFeedback(error.message, 'warning');
    return;
  }

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = 'Guardando...';
  }

  try {
    if (!navigator.onLine) {
      const pending = savePendingRecord('inventory_purchase', payload);
      showFeedback(`Sin conexion. Registro guardado en cola local (${pending.uuid_local}).`, 'warning');
      form.reset();
      updateCalculatedLabels();
      return;
    }

    await request('createInventoryPurchase', payload);
    showFeedback('Inventario guardado correctamente en Google Sheets.');
    form.reset();
    updateCalculatedLabels();

    await syncPendingInventory();
  } catch (error) {
    const pending = savePendingRecord('inventory_purchase', payload);
    if (error.code === 'MISSING_APPS_SCRIPT_URL') {
      showFeedback(
        `No hay URL de Apps Script configurada. Registro en cola local: ${pending.uuid_local}.`,
        'warning'
      );
    } else {
      showFeedback(
        `No se pudo enviar al servidor. Se guardo pendiente con UUID ${pending.uuid_local}.`,
        'warning'
      );
    }
    console.error(error);
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = 'Guardar en inventario';
    }
  }
}

function setupAppsScriptUrlControls() {
  const urlInput = document.getElementById('appsScriptUrl');
  const saveButton = document.getElementById('saveScriptUrl');

  if (urlInput) {
    urlInput.value = getAppsScriptUrl();
  }

  if (!saveButton || saveButton.dataset.bound === 'true') return;

  saveButton.addEventListener('click', () => {
    const value = urlInput ? urlInput.value : '';
    setAppsScriptUrl(value);
    if (!value.trim()) {
      showFeedback('URL de Apps Script borrada. Configurala para enviar a Google Sheets.', 'warning');
      return;
    }

    showFeedback('URL de Apps Script guardada correctamente.');
    syncPendingInventory()
      .then((result) => {
        if (result.synced > 0) {
          showFeedback(`URL guardada. Se sincronizaron ${result.synced} registros pendientes.`);
        }
      })
      .catch((error) => {
        console.error(error);
      });
  });

  saveButton.dataset.bound = 'true';
}

export function initInventoryPage() {
  const form = document.getElementById('inventoryForm');
  if (!form) return;

  const fechaCompraInput = document.getElementById('fechaCompra');
  const fechaVencimientoInput = document.getElementById('fechaVencimiento');
  const today = new Date();
  const todayIso = today.toISOString().split('T')[0];
  const nextMonth = new Date(today);
  nextMonth.setDate(nextMonth.getDate() + 30);
  const nextMonthIso = nextMonth.toISOString().split('T')[0];

  if (fechaCompraInput && !fechaCompraInput.value) {
    fechaCompraInput.value = todayIso;
  }

  if (fechaVencimientoInput && !fechaVencimientoInput.value) {
    fechaVencimientoInput.value = nextMonthIso;
  }

  const watchedInputs = ['precioCompra', 'porcentajeGanancia', 'cantidadComprada'];
  watchedInputs.forEach((id) => {
    const input = document.getElementById(id);
    if (!input || input.dataset.bound === 'true') return;
    input.addEventListener('input', updateCalculatedLabels);
    input.dataset.bound = 'true';
  });

  if (form.dataset.bound !== 'true') {
    form.addEventListener('submit', submitInventoryForm);
    form.dataset.bound = 'true';
  }

  setupAppsScriptUrlControls();
  bindAutoSyncInventory();
  updateCalculatedLabels();
}
