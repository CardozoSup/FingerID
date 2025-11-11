const { SerialPort } = require('serialport');

console.log('🔍 Escucha RAW del puerto serial - Capturando TODOS los bytes');
console.log('================================================\n');

require('dotenv').config();
const PORT = process.env.SENSOR_PORT || 'COM5';
const BAUDRATE = parseInt(process.env.SENSOR_BAUDRATE) || 9600;

const port = new SerialPort({
    path: PORT,
    baudRate: BAUDRATE,
    dataBits: 8,
    stopBits: 1,
    parity: 'none'
});

let totalBytes = 0;
let dataChunks = [];

port.on('open', () => {
    console.log('✓ Puerto COM5 abierto @ 9600 bps');
    console.log('✓ Esperando datos...\n');
    
    // Crear y enviar comando VFY_PWD (verificar contraseña)
    const packet = Buffer.from([
        0xEF, 0x01,             // Header
        0xFF, 0xFF, 0xFF, 0xFF, // Address
        0x01,                   // Tipo: Command
        0x00, 0x07,             // Length: 7 bytes
        0x13,                   // Comando: VFY_PWD
        0x00, 0x00, 0x00, 0x00, // Password: 00000000
        0x00, 0x1B              // Checksum
    ]);
    
    console.log('📤 Enviando comando VFY_PWD:');
    console.log('   Hex:', packet.toString('hex').toUpperCase());
    console.log('   Bytes:', [...packet]);
    console.log('   Estructura:');
    console.log('   - Header: EF 01');
    console.log('   - Address: FF FF FF FF');
    console.log('   - Type: 01 (Command)');
    console.log('   - Length: 00 07');
    console.log('   - Command: 13 (VFY_PWD)');
    console.log('   - Password: 00 00 00 00');
    console.log('   - Checksum: 00 1B');
    console.log('');
    
    port.write(packet);
});

port.on('data', (data) => {
    totalBytes += data.length;
    dataChunks.push(data);
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`📥 DATOS RECIBIDOS (Chunk #${dataChunks.length})`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Timestamp:', new Date().toISOString());
    console.log('Tamaño:', data.length, 'bytes');
    console.log('Hex:', data.toString('hex').toUpperCase());
    console.log('Bytes:', [...data]);
    console.log('ASCII:', data.toString('ascii').replace(/[^\x20-\x7E]/g, '.'));
    console.log('Binary:', [...data].map(b => b.toString(2).padStart(8, '0')).join(' '));
    console.log('Total acumulado:', totalBytes, 'bytes');
    console.log('');
    
    // Intentar interpretar como paquete AS608
    if (data.length >= 2 && data[0] === 0xEF && data[1] === 0x01) {
        console.log('✨ ¡PARECE UN PAQUETE AS608!');
        if (data.length >= 9) {
            const address = data.readUInt32BE(2);
            const type = data[6];
            const length = data.readUInt16BE(7);
            console.log('   - Address:', address.toString(16).toUpperCase().padStart(8, '0'));
            console.log('   - Tipo:', type === 0x07 ? 'ACK' : type === 0x01 ? 'Command' : type);
            console.log('   - Length:', length);
            
            if (data.length >= 10) {
                const confirmCode = data[9];
                const confirmMessages = {
                    0x00: 'OK - Comando exitoso',
                    0x01: 'Error al recibir paquete',
                    0x13: 'Contraseña incorrecta'
                };
                console.log('   - Código confirmación:', '0x' + confirmCode.toString(16).toUpperCase(), 
                    '-', confirmMessages[confirmCode] || 'Desconocido');
            }
        }
    }
});

port.on('error', (err) => {
    console.error('❌ Error en puerto:', err.message);
});

port.on('close', () => {
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('RESUMEN FINAL');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Total chunks recibidos:', dataChunks.length);
    console.log('Total bytes recibidos:', totalBytes);
    
    if (totalBytes > 0) {
        console.log('\n✅ ¡EL PUERTO SÍ ESTÁ RECIBIENDO DATOS!');
        console.log('   El problema era cómo estábamos interpretando los datos.');
    } else {
        console.log('\n❌ NO SE RECIBIÓ NINGÚN DATO');
        console.log('   Posibles causas:');
        console.log('   1. Cable RX desconectado o invertido');
        console.log('   2. Cable WAKEUP conectado a GND (sensor dormido)');
        console.log('   3. Baudrate incorrecto');
        console.log('   4. Sensor apagado o dañado');
    }
    
    console.log('\n🔌 Puerto cerrado');
});

// Mantener script vivo por 5 segundos
setTimeout(() => {
    console.log('\n⏱️  Tiempo de espera terminado (5 segundos)');
    port.close();
}, 5000);
