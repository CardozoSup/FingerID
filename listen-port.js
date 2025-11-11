// Script para escuchar pasivamente el puerto serial
const { SerialPort } = require('serialport');

require('dotenv').config();
const PORT = process.env.SENSOR_PORT || 'COM5';
const BAUDRATE = parseInt(process.env.SENSOR_BAUDRATE) || 57600;

console.log('╔════════════════════════════════════════════════╗');
console.log('║  👂 Escucha Pasiva del Puerto Serial          ║');
console.log('╚════════════════════════════════════════════════╝\n');

console.log(`📍 Puerto: ${PORT}`);
console.log(`⚡ Baudrate: ${BAUDRATE} bps`);
console.log('\n🔊 Escuchando cualquier dato del sensor...');
console.log('   (Presiona Ctrl+C para salir)\n');
console.log('═══════════════════════════════════════════════════\n');

const port = new SerialPort({
    path: PORT,
    baudRate: BAUDRATE,
    dataBits: 8,
    stopBits: 1,
    parity: 'none'
});

let dataReceived = false;

port.on('open', () => {
    console.log('✅ Puerto abierto, esperando datos...\n');
});

port.on('data', (data) => {
    dataReceived = true;
    console.log('📥 ¡DATOS RECIBIDOS!');
    console.log(`   Hex: ${data.toString('hex')}`);
    console.log(`   Dec: [${Array.from(data).join(', ')}]`);
    console.log(`   ASCII: ${data.toString('ascii').replace(/[^\x20-\x7E]/g, '.')}`);
    console.log('');
});

port.on('error', (err) => {
    console.error('❌ Error:', err.message);
    process.exit(1);
});

// Timeout después de 10 segundos
setTimeout(() => {
    if (!dataReceived) {
        console.log('⏱️  No se recibieron datos en 10 segundos');
        console.log('\n💡 Sugerencias:');
        console.log('   1. Verifica que el sensor esté recibiendo alimentación');
        console.log('   2. El cable RX del adaptador debe estar conectado al TX del sensor');
        console.log('   3. Prueba tocar el sensor con el dedo por si envía datos');
        console.log('   4. Algunos sensores solo envían datos cuando se les pregunta\n');
    }
    process.exit(0);
}, 10000);

// Enviar un comando simple después de 2 segundos
setTimeout(() => {
    console.log('📤 Enviando comando de verificación...\n');
    const packet = Buffer.from('ef01ffffffff010007130000000000001b', 'hex');
    port.write(packet);
}, 2000);
