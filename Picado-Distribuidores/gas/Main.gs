function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'health';

  if (action === 'health') {
    return jsonResponse({ success: true, message: 'Picado API online' });
  }

  if (action === 'listInventoryPurchases') {
    const rows = getAllInventoryPurchases();
    return jsonResponse({ success: true, data: rows });
  }

  return jsonResponse({ success: false, error: `Accion no soportada en GET: ${action}` });
}

function doPost(e) {
  try {
    const req = parseRequest(e);
    const action = req.action;
    const payload = req.payload || {};

    if (!action) {
      return jsonResponse({ success: false, error: 'Falta la accion en la solicitud.' });
    }

    switch (action) {
      case 'createInventoryPurchase': {
        const result = createInventoryPurchase(payload);
        return jsonResponse({ success: true, data: result });
      }

      case 'syncPendingInventory': {
        const items = Array.isArray(payload.items) ? payload.items : [];
        const result = items.map((item) => createInventoryPurchase(item));
        return jsonResponse({ success: true, data: result });
      }

      default:
        return jsonResponse({ success: false, error: `Accion no soportada: ${action}` });
    }
  } catch (error) {
    return jsonResponse({ success: false, error: error.message });
  }
}