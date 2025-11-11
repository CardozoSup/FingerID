// Test con configuraciones especiales para adaptadores genéricos
const { SerialPort } = require('serialport');

require('dotenv').config();
const PORT = process.env.SENSOR_PORT || 'COM5';
const BAUDRATE = parseInt(process.env.SENSOR_BAUDRATE) || 57600;

console.log('╔════════════════════════════════════════════════════════╗');
console.log('║  🔧 Test con Config. para Adaptadores Genéricos      ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

console.log(`📍 Puerto: ${PORT}`);
console.log('⚡ Probando diferentes configuraciones...\n');
console.log('═══════════════════════════════════════════════════════════\n');

const configurations = [
    {
        name: 'Configuración 1: Sin control de flujo',
        config: {
            path: PORT,
            baudRate: BAUDRATE,
            dataBits: 8,
            stopBits: 1,
            parity: 'none',
            rtscts: false,
            xon: false,
            xoff: false,
            xany: false
        }
    },
    {
        name: 'Configuración 2: Con RTS/CTS',
        config: {
            path: PORT,
            baudRate: BAUDRATE,
            dataBits: 8,
            stopBits: 1,
            parity: 'none',
            rtscts: true
        }
    },
    {
        name: 'Configuración 3: DTR/RTS activados',
        config: {
            path: PORT,
            baudRate: BAUDRATE,
            dataBits: 8,
            stopBits: 1,
            parity: 'none',
            rtscts: false,
            autoOpen: false
        }
    },
    {
        name: 'Configuración 4: High latency (para genéricos)',
        config: {
            path: PORT,
            baudRate: BAUDRATE,
            dataBits: 8,
            stopBits: 1,
            parity: 'none',
            rtscts: false,
            highWaterMark: 65536
        }
    }
];

async function testConfiguration(configObj) {
    return new Promise((resolve) => {
        console.log(`\n🔍 ${configObj.name}`);
        
        const port = new SerialPort(configObj.config);
        
        let responseReceived = false;
        let timeout;
        
        port.on('open', async () => {
            console.log('   ✓ Puerto abierto');
            
            // Para config 3, activar DTR y RTS manualmente
            if (configObj.name.includes('DTR/RTS')) {
                try {
                    await port.set({ dtr: true, rts: true });
                    console.log('   ✓ DTR y RTS activados');
                } catch (err) {
                    console.log('   ⚠️  No se pudieron activar DTR/RTS');
                }
            }
            
            port.on('data', (data) => {
                console.log(`   ✅ ¡RESPUESTA RECIBIDA!`);
                console.log(`   📥 Datos: ${data.toString('hex')}`);
                responseReceived = true;
                clearTimeout(timeout);
                port.close(() => resolve(true));
            });
            
            // Enviar comando de verificación
            const packet = Buffer.from('ef01ffffffff010007130000000000001b', 'hex');
            console.log('   📤 Enviando comando...');
            
            port.write(packet, (err) => {
                if (err) {
                    console.log(`   ❌ Error al enviar: ${err.message}`);
                }
            });
            
            timeout = setTimeout(() => {
                if (!responseReceived) {
                    console.log('   ⏱️  Sin respuesta');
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
    let found = false;
    
    for (const config of configurations) {
        const result = await testConfiguration(config);
        if (result) {
            console.log('\n╔════════════════════════════════════════════════════════╗');
            console.log('║  🎉 ¡CONFIGURACIÓN EXITOSA ENCONTRADA!               ║');
            console.log('╚════════════════════════════════════════════════════════╝\n');
            console.log(`✅ La configuración que funciona es: ${config.name}\n`);
            found = true;
            break;
        }
        
        // Pausa entre pruebas
        await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    if (!found) {
        console.log('\n╔════════════════════════════════════════════════════════╗');
        console.log('║  ❌ NINGUNA CONFIGURACIÓN FUNCIONÓ                    ║');
        console.log('╚════════════════════════════════════════════════════════╝\n');
        console.log('💡 Pruebas adicionales para adaptadores genéricos:\n');
        console.log('1. 🔄 Descargar e instalar driver CH340:');
        console.log('   https://sparks.gogo.co.nz/ch340.html\n');
        console.log('2. 🔄 O intentar el driver FTDI universal:');
        console.log('   https://ftdichip.com/drivers/vcp-drivers/\n');
        console.log('3. 🔌 Probar en otro puerto USB (USB 2.0 preferentemente)\n');
        console.log('4. 🔧 Verificar físicamente las conexiones TX/RX\n');
        console.log('5. 📱 Si tienes otro adaptador USB-UART, pruébalo\n');
    }
}

main().catch(console.error);
