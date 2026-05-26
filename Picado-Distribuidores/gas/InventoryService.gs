function createInventoryPurchase(data) {
  validateRequiredFields(data, [
    'categoria_producto',
    'marca',
    'cantidad_comprada',
    'precio_compra_unitario',
    'porcentaje_ganancia',
    'fecha_compra',
    'fecha_vencimiento'
  ]);

  const cantidad = toNumber(data.cantidad_comprada);
  const precioCompra = toNumber(data.precio_compra_unitario);
  const porcentaje = toNumber(data.porcentaje_ganancia);

  if (cantidad <= 0) {
    throw new Error('cantidad_comprada debe ser mayor que cero.');
  }

  if (precioCompra < 0 || porcentaje < 0) {
    throw new Error('precio_compra_unitario y porcentaje_ganancia no pueden ser negativos.');
  }

  const gananciaUnitaria = toNumber(data.ganancia_unitaria_cordobas) || precioCompra * (porcentaje / 100);
  const gananciaTotal = toNumber(data.ganancia_total_cordobas) || gananciaUnitaria * cantidad;
  const precioVentaSugerido = toNumber(data.precio_venta_sugerido_unitario) || precioCompra + gananciaUnitaria;

  const now = formatDate(new Date());
  const record = {
    id_registro: generateId('INVCOMPRA'),
    categoria_producto: String(data.categoria_producto || ''),
    marca: String(data.marca || ''),
    cantidad_comprada: cantidad,
    precio_compra_unitario: precioCompra,
    porcentaje_ganancia: porcentaje,
    ganancia_unitaria_cordobas: gananciaUnitaria,
    ganancia_total_cordobas: gananciaTotal,
    precio_venta_sugerido_unitario: precioVentaSugerido,
    fecha_compra: String(data.fecha_compra || ''),
    fecha_vencimiento: String(data.fecha_vencimiento || ''),
    moneda: String(data.moneda || 'NIO'),
    uuid_local: String(data.uuid_local || ''),
    estado_sync: String(data.estado_sync || 'synced'),
    fecha_creacion: now
  };

  appendRecordByHeaders(CONFIG.SHEETS.INVENTORY_PURCHASES, record, [
    'id_registro',
    'categoria_producto',
    'marca',
    'cantidad_comprada',
    'precio_compra_unitario',
    'porcentaje_ganancia',
    'ganancia_unitaria_cordobas',
    'ganancia_total_cordobas',
    'precio_venta_sugerido_unitario',
    'fecha_compra',
    'fecha_vencimiento',
    'moneda',
    'uuid_local',
    'estado_sync',
    'fecha_creacion'
  ]);

  saveSyncLog({
    uuid_local: record.uuid_local,
    tipo_registro: 'inventory_purchase',
    estado: 'ok',
    mensaje: 'Registro guardado'
  });

  return record;
}

function getAllInventoryPurchases() {
  const sheet = getSheet(CONFIG.SHEETS.INVENTORY_PURCHASES);
  const lastRow = sheet.getLastRow();
  const headers = getHeaders(sheet);

  if (lastRow <= 1 || headers.length === 0) {
    return [];
  }

  const data = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return data.map((row) => {
    const item = {};
    headers.forEach((header, index) => {
      item[header] = row[index];
    });
    return item;
  });
}

function saveSyncLog(data) {
  const record = {
    id_sync: generateId('SYNC'),
    uuid_local: String(data.uuid_local || ''),
    tipo_registro: String(data.tipo_registro || 'inventory_purchase'),
    estado: String(data.estado || 'ok'),
    fecha_sync: formatDate(new Date()),
    mensaje: String(data.mensaje || '')
  };

  appendRecordByHeaders(CONFIG.SHEETS.SYNC_LOG, record, [
    'id_sync',
    'uuid_local',
    'tipo_registro',
    'estado',
    'fecha_sync',
    'mensaje'
  ]);
}