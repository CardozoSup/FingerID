// Script para probar diferentes baudrates con el sensor AS608
const { SerialPort } = require('serialport');

require('dotenv').config();
const PORT = process.env.SENSOR_PORT || 'COM11';
// Todos los baudrates posibles del AS608 (9600 x N)
const BAUDRATES = [
    9600, 14400, 19200, 28800, 38400, 57600, 76800, 115200, 153600
];
const DEFAULT_BAUDRATE = parseInt(process.env.SENSOR_BAUDRATE) || 57600;
const ADDRESS = 0xFFFFFFFF;
const PACKET_START = 0xEF01;

function createVerifyPacket() {
    const packet = Buffer.alloc(17);
    
    // Header
    packet.writeUInt16BE(PACKET_START, 0);
    packet.writeUInt32BE(ADDRESS, 2);
    packet.writeUInt8(0x01, 6); // Tipo de paquete: comando
    packet.writeUInt16BE(0x0007, 7); // Longitud
    packet.writeUInt8(0x13, 9); // Comando: VERIFY_PASSWORD
    packet.writeUInt32BE(0x00000000, 10); // Password por defecto
    
    // Checksum
    const checksum = 0x01 + 0x00 + 0x07 + 0x13 + 0x00 + 0x00 + 0x00 + 0x00;
    packet.writeUInt16BE(checksum, 15);
    
    return packet;
}

async function testBaudrate(baudrate) {
    return new Promise((resolve) => {
        console.log(`\n🔍 Probando baudrate ${baudrate}...`);
        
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
            console.log(`   ✓ Puerto abierto`);
            
            port.on('data', (data) => {
                console.log(`   ✅ ¡RESPUESTA RECIBIDA!`);
                console.log(`   📥 Datos: ${data.toString('hex')}`);
                responseReceived = true;
                clearTimeout(timeout);
                port.close(() => resolve(true));
            });

            const packet = createVerifyPacket();
            console.log(`   📤 Enviando: ${packet.toString('hex')}`);
            
            port.write(packet, (err) => {
                if (err) {
                    console.log(`   ❌ Error al enviar: ${err.message}`);
                    port.close(() => resolve(false));
                    return;
                }
            });

            timeout = setTimeout(() => {
                if (!responseReceived) {
                    console.log(`   ⏱️  Sin respuesta (timeout)`);
                    port.close(() => resolve(false));
                }
            }, 3000);
        });

        port.on('error', (err) => {
            console.log(`   ❌ Error: ${err.message}`);
            resolve(false);
        });
    });
}

async function main() {
    console.log('╔════════════════════════════════════════════════╗');
    console.log('║  🔧 Prueba de Baudrate para Sensor AS608      ║');
    console.log('╚════════════════════════════════════════════════╝');
    console.log(`\n📍 Puerto: ${PORT}`);
    console.log('🔄 Probando diferentes baudrates...\n');
    console.log('═══════════════════════════════════════════════════');

    let found = false;

    for (const baudrate of BAUDRATES) {
        // Si se especifica SENSOR_BAUDRATE, probarlo primero
        if (baudrate === DEFAULT_BAUDRATE) {
            const result = await testBaudrate(baudrate);
            if (result) {
                // ...existing code...
                break;
            }
            await new Promise(resolve => setTimeout(resolve, 500));
            continue;
        }
        const result = await testBaudrate(baudrate);
        if (result) {
            console.log(`\n╔════════════════════════════════════════════════╗`);
            console.log(`║  🎉 ¡SENSOR ENCONTRADO!                        ║`);
            console.log(`╚════════════════════════════════════════════════╝`);
            console.log(`\n✅ Baudrate correcto: ${baudrate} bps`);
            console.log(`\n📝 Actualiza server.js con:`);
            console.log(`   const sensor = new FingerprintSensor('${PORT}', ${baudrate});\n`);
            found = true;
            break;
        }
        
        // Esperar un poco entre pruebas
        await new Promise(resolve => setTimeout(resolve, 500));
    }

    if (!found) {
        console.log('\n╔════════════════════════════════════════════════╗');
        console.log('║  ❌ NO SE RECIBIÓ RESPUESTA                    ║');
        console.log('╚════════════════════════════════════════════════╝');
        console.log('\n⚠️  Posibles problemas:\n');
        console.log('1. 🔌 Cable TX/RX invertido');
        console.log('   → Intercambia los cables TX y RX del sensor');
        console.log('');
        console.log('2. ⚡ Alimentación incorrecta');
        console.log('   → Verifica que el sensor tenga 3.3V o 5V');
        console.log('   → Asegúrate de conectar VCC y GND correctamente');
        console.log('');
        console.log('3. 🔧 Puerto incorrecto');
        console.log('   → Ejecuta: npm run check-ports');
        console.log('   → Verifica que COM5 sea el puerto correcto');
        console.log('');
        console.log('4. 🔴 Sensor dañado o en modo bloqueado');
        console.log('   → Desconecta y vuelve a conectar el sensor');
        console.log('   → Verifica el LED del sensor (debe parpadear)');
        console.log('');
        console.log('📖 Conexiones del sensor AS608:');
        console.log('   • VCC (Rojo)    → 3.3V o 5V');
        console.log('   • GND (Negro)   → GND');
        console.log('   • TX  (Verde)   → RX del adaptador');
        console.log('   • RX  (Blanco)  → TX del adaptador\n');
    }
}

main().catch(console.error);
