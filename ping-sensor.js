// Script para hacer ping continuo al sensor
const { SerialPort } = require('serialport');

require('dotenv').config();
const PORT = process.env.SENSOR_PORT || 'COM5';
const BAUDRATE = parseInt(process.env.SENSOR_BAUDRATE) || 57600;

console.log('╔════════════════════════════════════════════════╗');
console.log('║  🔁 Ping Continuo al Sensor AS608             ║');
console.log('╚════════════════════════════════════════════════╝\n');

console.log(`📍 Puerto: ${PORT}`);
console.log(`⚡ Baudrate: ${BAUDRATE} bps`);
console.log('\n🔄 Enviando comandos cada 2 segundos...');
console.log('   Observa el LED ROJO del adaptador USB-UART');
console.log('   (Presiona Ctrl+C para salir)\n');
console.log('═══════════════════════════════════════════════════\n');

const port = new SerialPort({
    path: PORT,
    baudRate: BAUDRATE,
    dataBits: 8,
    stopBits: 1,
    parity: 'none'
});

let commandCount = 0;
let responseCount = 0;
let intervalId;

port.on('open', () => {
    console.log('✅ Puerto abierto\n');
    
    // Enviar comandos periódicamente
    intervalId = setInterval(() => {
        commandCount++;
        const packet = Buffer.from('ef01ffffffff010007130000000000001b', 'hex');
        
        console.log(`📤 [${commandCount}] Enviando comando... (LED ROJO debe prender)`);
        port.write(packet, (err) => {
            if (err) {
                console.log(`   ❌ Error al enviar: ${err.message}`);
            }
        });
    }, 2000);
});

port.on('data', (data) => {
    responseCount++;
    console.log(`\n🎉 ¡¡¡RESPUESTA RECIBIDA!!! (${responseCount})`);
    console.log(`📥 Hex: ${data.toString('hex')}`);
    console.log(`📥 Dec: [${Array.from(data).join(', ')}]\n`);
});

port.on('error', (err) => {
    console.error('❌ Error:', err.message);
    if (intervalId) clearInterval(intervalId);
    process.exit(1);
});

// Resumen cada 10 segundos
let summaryInterval = setInterval(() => {
    console.log(`\n📊 Resumen:`);
    console.log(`   • Comandos enviados: ${commandCount}`);
    console.log(`   • Respuestas recibidas: ${responseCount}`);
    console.log(`   • Tasa de éxito: ${commandCount > 0 ? ((responseCount/commandCount)*100).toFixed(1) : 0}%\n`);
}, 10000);

process.on('SIGINT', () => {
    console.log('\n\n🛑 Deteniendo...');
    console.log(`\n📊 RESUMEN FINAL:`);
    console.log(`   • Comandos enviados: ${commandCount}`);
    console.log(`   • Respuestas recibidas: ${responseCount}`);
    
    if (responseCount === 0) {
        console.log('\n❌ NO SE RECIBIÓ NINGUNA RESPUESTA\n');
        console.log('🔍 Diagnóstico:');
        console.log('   ✅ TX funciona (LED rojo prende)');
        console.log('   ❌ RX NO funciona (no hay respuestas)\n');
        console.log('💡 Soluciones:');
        console.log('   1. Verifica el cable RX del adaptador → TX del sensor');
        console.log('   2. Intercambia los cables TX/RX si no lo has hecho');
        console.log('   3. Prueba con otro adaptador USB-UART');
        console.log('   4. Mide con multímetro si hay voltaje en TX del sensor\n');
    } else {
        console.log('\n✅ ¡El sensor SÍ responde!\n');
    }
    
    if (intervalId) clearInterval(intervalId);
    if (summaryInterval) clearInterval(summaryInterval);
    port.close(() => process.exit(0));
});

console.log('💡 TIP: Si el LED ROJO prende cuando enviamos comandos,');
console.log('   significa que TX funciona. Falta que RX funcione.\n');
