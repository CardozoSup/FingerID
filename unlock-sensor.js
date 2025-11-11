// Script para intentar desbloquear y resetear el sensor AS608
const { SerialPort } = require('serialport');

require('dotenv').config();
const PORT = process.env.SENSOR_PORT || 'COM5';
const BAUDRATES = [
    9600, 19200, 38400, 57600, 115200
];
const DEFAULT_BAUDRATE = parseInt(process.env.SENSOR_BAUDRATE) || 57600;

// Diferentes direcciones posibles
const ADDRESSES = [
    0xFFFFFFFF, // Dirección por defecto
    0x00000000, // Dirección alternativa 1
    0x01010101, // Dirección alternativa 2
];

// Diferentes passwords comunes
const PASSWORDS = [
    [0x00, 0x00, 0x00, 0x00], // Password por defecto
    [0xFF, 0xFF, 0xFF, 0xFF], // Password alternativo
    [0x12, 0x34, 0x56, 0x78], // Password común 1
    [0x00, 0x00, 0x00, 0x01], // Password común 2
];

function createPacket(address, command, data = []) {
    const length = data.length + 3;
    const packet = Buffer.alloc(9 + length);
    
    // Header
    packet.writeUInt16BE(0xEF01, 0);
    packet.writeUInt32BE(address, 2);
    packet.writeUInt8(0x01, 6); // Tipo de paquete: comando
    packet.writeUInt16BE(length, 7);
    packet.writeUInt8(command, 9);
    
    // Data
    for (let i = 0; i < data.length; i++) {
        packet.writeUInt8(data[i], 10 + i);
    }
    
    // Checksum
    let checksum = 0x01 + (length >> 8) + (length & 0xFF) + command;
    for (let val of data) {
        checksum += val;
    }
    packet.writeUInt16BE(checksum & 0xFFFF, 9 + length - 2);
    
    return packet;
}

async function testCombination(baudrate, address, password) {
    return new Promise((resolve) => {
        const port = new SerialPort({
            path: PORT,
            baudRate: baudrate,
            dataBits: 8,
            stopBits: 1,
            parity: 'none'
        });

        let responseReceived = false;
        let timeout;

        port.on('open', () => {
            port.on('data', (data) => {
                console.log(`      ✅ ¡RESPUESTA!: ${data.toString('hex')}`);
                responseReceived = true;
                clearTimeout(timeout);
                port.close(() => resolve({
                    success: true,
                    baudrate,
                    address: address.toString(16).padStart(8, '0'),
                    password: password.map(b => b.toString(16).padStart(2, '0')).join(''),
                    response: data.toString('hex')
                }));
            });

            // Crear paquete de verificación de password
            const packet = createPacket(address, 0x13, password); // 0x13 = VERIFY_PASSWORD
            port.write(packet);

            timeout = setTimeout(() => {
                if (!responseReceived) {
                    port.close(() => resolve({ success: false }));
                }
            }, 2000);
        });

        port.on('error', () => {
            resolve({ success: false });
        });
    });
}

async function main() {
    console.log('╔════════════════════════════════════════════════════════╗');
    console.log('║  🔓 Intento de Desbloqueo del Sensor AS608           ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');

    console.log(`📍 Puerto: ${PORT}`);
    console.log(`🔍 Probando ${BAUDRATES.length} baudrates x ${ADDRESSES.length} direcciones x ${PASSWORDS.length} passwords`);
    console.log(`   = ${BAUDRATES.length * ADDRESSES.length * PASSWORDS.length} combinaciones posibles\n`);
    console.log('═══════════════════════════════════════════════════════════\n');

    let found = false;
    let testCount = 0;
    const totalTests = BAUDRATES.length * ADDRESSES.length * PASSWORDS.length;

    for (const baudrate of BAUDRATES) {
        if (found) break;
        console.log(`\n🔄 Probando baudrate ${baudrate}...`);

        for (const address of ADDRESSES) {
            if (found) break;
            const addrHex = address.toString(16).padStart(8, '0').toUpperCase();
            console.log(`   📌 Dirección: 0x${addrHex}`);

            for (const password of PASSWORDS) {
                testCount++;
                const passHex = password.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
                process.stdout.write(`      🔑 Password: 0x${passHex} [${testCount}/${totalTests}]... `);

                const result = await testCombination(baudrate, address, password);

                if (result.success) {
                    console.log('');
                    console.log('\n╔════════════════════════════════════════════════════════╗');
                    console.log('║  🎉 ¡SENSOR ENCONTRADO Y DESBLOQUEADO!                ║');
                    console.log('╚════════════════════════════════════════════════════════╝\n');
                    console.log('✅ Configuración correcta:');
                    console.log(`   • Baudrate: ${result.baudrate} bps`);
                    console.log(`   • Dirección: 0x${result.address.toUpperCase()}`);
                    console.log(`   • Password: 0x${result.password.toUpperCase()}`);
                    console.log(`   • Respuesta: ${result.response}\n`);
                    console.log('📝 Actualiza fingerprint.js con:');
                    console.log(`   this.baudRate = ${result.baudrate};`);
                    console.log(`   this.address = 0x${result.address.toUpperCase()};`);
                    console.log('');
                    console.log('📝 Actualiza server.js con:');
                    console.log(`   const sensor = new FingerprintSensor('${PORT}', ${result.baudrate});\n`);
                    found = true;
                    break;
                } else {
                    console.log('✗');
                }

                // Pequeña pausa entre intentos
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }
    }

    if (!found) {
        console.log('\n\n╔════════════════════════════════════════════════════════╗');
        console.log('║  ❌ NO SE PUDO COMUNICAR CON EL SENSOR                ║');
        console.log('╚════════════════════════════════════════════════════════╝\n');
        console.log('⚠️  El sensor no responde con ninguna combinación.\n');
        console.log('💡 Posibles causas:');
        console.log('   1. 🔌 Cables TX/RX están físicamente invertidos');
        console.log('      → El cable TX del sensor debe ir al pin RX del adaptador');
        console.log('      → El cable RX del sensor debe ir al pin TX del adaptador');
        console.log('');
        console.log('   2. ⚡ Problema de alimentación');
        console.log('      → Verifica que VCC esté conectado (LED azul debe parpadear)');
        console.log('      → Asegúrate de usar 3.3V o 5V según tu sensor');
        console.log('');
        console.log('   3. 🔧 Cable TX del sensor desconectado o roto');
        console.log('      → El adaptador puede enviar (TX funciona)');
        console.log('      → Pero el sensor no puede responder (RX no funciona)');
        console.log('');
        console.log('   4. 📡 Sensor con hardware dañado');
        console.log('      → Si funcionó en otro PC, revisa las conexiones');
        console.log('      → Intenta las mismas conexiones que en el otro PC\n');
        
        console.log('🔧 Prueba siguiente:');
        console.log('   Intercambia FÍSICAMENTE los cables TX y RX:');
        console.log('   • Lo que estaba en TX del adaptador → muévelo a RX');
        console.log('   • Lo que estaba en RX del adaptador → muévelo a TX');
        console.log('   Luego ejecuta nuevamente: node test-sensor.js\n');
    }
}

main().catch(console.error);
