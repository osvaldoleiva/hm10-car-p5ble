// HM-10 / CC2541 BLE UART suele usar:
// Servicio:        0000ffe0-0000-1000-8000-00805f9b34fb
// Característica:  0000ffe1-0000-1000-8000-00805f9b34fb
const SERVICE_UUID = '0000ffe0-0000-1000-8000-00805f9b34fb';
const CHARACTERISTIC_UUID = '0000ffe1-0000-1000-8000-00805f9b34fb';

let myBLE;
let txCharacteristic = null;
let isConnected = false;
let lastCommand = 'S';
let statusEl;
let isWriting = false;
let pendingCommand = null;

function setup() {
  const canvas = createCanvas(300, 160);
  canvas.parent('canvas-holder');
  textAlign(CENTER, CENTER);
  textSize(18);

  myBLE = new p5ble();
  statusEl = document.getElementById('status');

  document.getElementById('connectBtn').addEventListener('click', connectToBle);
  document.getElementById('disconnectBtn').addEventListener('click', disconnectFromBle);

  document.querySelectorAll('[data-command]').forEach((button) => {
    const command = button.dataset.command;

    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      sendCommand(command);
    });

    button.addEventListener('pointerup', () => sendCommand('S'));
    button.addEventListener('pointercancel', () => sendCommand('S'));
    button.addEventListener('pointerleave', () => sendCommand('S'));
  });
}

function connectToBle() {
  updateStatus('Abriendo selector Bluetooth...', false);
  txCharacteristic = null;
  setConnected(false);

  // p5.ble pide el dispositivo por servicio y luego retorna características.
  // En HM-10 normalmente buscamos FFE1.
  myBLE.connect(SERVICE_UUID, gotCharacteristics);
}

function disconnectFromBle() {
  sendCommand('S');
  if (myBLE) myBLE.disconnect();
  txCharacteristic = null;
  setConnected(false, 'Desconectado');
}

function gotCharacteristics(error, characteristics) {
  if (error) {
    console.error(error);
    txCharacteristic = null;
    setConnected(false, 'Conexión cancelada o fallida');
    return;
  }

  // Según versión de p5.ble, puede llegar un array o una característica directa.
  const list = Array.isArray(characteristics)
    ? characteristics
    : (characteristics ? [characteristics] : []);

  if (list.length === 0) {
    console.error('No llegaron características desde p5.ble');
    txCharacteristic = null;
    setConnected(false, 'No se encontraron características BLE');
    return;
  }

  console.table(list.map((c) => ({
    uuid: c.uuid,
    write: !!c.properties?.write,
    writeWithoutResponse: !!c.properties?.writeWithoutResponse,
    notify: !!c.properties?.notify,
    read: !!c.properties?.read,
  })));

  txCharacteristic = list.find((c) => c.uuid.toLowerCase() === CHARACTERISTIC_UUID)
    || list.find((c) => c.properties?.writeWithoutResponse)
    || list.find((c) => c.properties?.write)
    || null;

  if (!txCharacteristic) {
    console.error('Características recibidas, pero ninguna permite escritura', list);
    setConnected(false, 'El HM-10 no expuso una característica escribible');
    return;
  }

  myBLE.onDisconnected(onDisconnected);
  setConnected(true, `Conectado a ${txCharacteristic.uuid}`);

  // Detiene por seguridad al conectar.
  sendCommand('S');
}

function onDisconnected() {
  txCharacteristic = null;
  setConnected(false, 'Bluetooth desconectado');
}

async function sendCommand(command) {
  lastCommand = command;

  if (!isConnected || !txCharacteristic) {
    updateStatus('Conecta el HM-10 antes de enviar comandos', false);
    return;
  }

  // Evita solapar escrituras BLE; Chrome puede fallar si recibe muchos comandos seguidos.
  if (isWriting) {
    pendingCommand = command;
    return;
  }

  isWriting = true;
  try {
    // HM-10 recibe bytes ASCII por su UART BLE. Enviamos una sola letra.
    const data = new TextEncoder().encode(command);

    // Muchos HM-10/clones sólo soportan Write Without Response.
    if (txCharacteristic.properties?.writeWithoutResponse && txCharacteristic.writeValueWithoutResponse) {
      await txCharacteristic.writeValueWithoutResponse(data);
    } else if (txCharacteristic.properties?.write && txCharacteristic.writeValueWithResponse) {
      await txCharacteristic.writeValueWithResponse(data);
    } else {
      // Fallback para navegadores/librerías antiguas.
      await txCharacteristic.writeValue(data);
    }

    updateStatus(`Enviado: ${command}`, true);
  } catch (err) {
    console.error('Error escribiendo comando BLE:', err);
    updateStatus(`Error enviando ${command}: ${err.name || err.message}`, false);
  } finally {
    isWriting = false;
    if (pendingCommand !== null) {
      const next = pendingCommand;
      pendingCommand = null;
      sendCommand(next);
    }
  }
}

function setConnected(value, message) {
  isConnected = value;
  updateStatus(message || (value ? 'Conectado' : 'Desconectado'), value);
}

function updateStatus(message, connected) {
  statusEl.textContent = message;
  statusEl.className = `status ${connected ? 'connected' : 'disconnected'}`;
}

function draw() {
  background(isConnected ? 220 : 245);
  fill(20);
  text(isConnected ? 'BLE conectado' : 'BLE desconectado', width / 2, 45);
  text(`Último comando: ${lastCommand}`, width / 2, 90);
  text('HM-10 UART BLE', width / 2, 130);
}

function keyPressed() {
  const keyMap = {
  w: 'F', W: 'F', ArrowUp: 'F',
  s: 'B', S: 'B', ArrowDown: 'B',
  a: 'L', A: 'L', ArrowLeft: 'L',
  d: 'R', D: 'R', ArrowRight: 'R',
  u: 'U', U: 'U',
  v: 'V', V: 'V',
  ' ': 'S'
};

  const command = keyMap[key];
  if (command) sendCommand(command);
}

function keyReleased() {
  sendCommand('S');
}
