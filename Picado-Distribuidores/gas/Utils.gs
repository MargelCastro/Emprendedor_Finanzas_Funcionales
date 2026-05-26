function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function parseRequest(e) {
  if (!e || !e.postData || !e.postData.contents) {
    throw new Error('Solicitud vacia o invalida.');
  }

  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (error) {
    throw new Error('JSON invalido en la solicitud.');
  }

  return body;
}

function generateId(prefix) {
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMddHHmmss');
  const random = Math.floor(Math.random() * 9000 + 1000);
  return `${prefix}_${stamp}_${random}`;
}

function formatDate(date) {
  return Utilities.formatDate(new Date(date), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
}

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function validateRequiredFields(data, fields) {
  fields.forEach((field) => {
    const value = data[field];
    if (value === null || value === undefined || value === '') {
      throw new Error(`Campo requerido faltante: ${field}`);
    }
  });
}