// Script para intentar resetear y despertar el sensor AS608
const { SerialPort } = require('serialport');

require('dotenv').config();
const PORT = process.env.SENSOR_PORT || 'COM5';
const BAUDRATE = parseInt(process.env.SENSOR_BAUDRATE) || 57600; // Baudrate más común

console.log('╔════════════════════════════════════════════════════════╗');
console.log('║  🔄 Intento de RESET del Sensor AS608                ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

console.log('📍 Puerto: COM5');
console.log('⚡ Baudrate: 57600 bps\n');
console.log('🔄 Intentando diferentes métodos de activación...\n');
console.log('═══════════════════════════════════════════════════════════\n');

async function testWithSignals() {
    return new Promise((resolve) => {
        console.log('🔌 Método 1: Activar DTR y RTS (señales de control)\n');
        
        const port = new SerialPort({
            path: PORT,
            baudRate: BAUDRATE,
            dataBits: 8,
            stopBits: 1,
            parity: 'none',
            autoOpen: false
        });

        port.open(async (err) => {
            if (err) {
                console.log(`   ❌ Error: ${err.message}\n`);
                resolve(false);
                return;
            }

            console.log('   ✓ Puerto abierto');

            // Intentar activar señales DTR y RTS
            try {
                console.log('   🔧 Activando DTR (Data Terminal Ready)...');
                await port.set({ dtr: true });
                await sleep(100);
                
                console.log('   🔧 Activando RTS (Request To Send)...');
                await port.set({ rts: true });
                await sleep(100);
                
                console.log('   ✓ Señales activadas');
            } catch (e) {
                console.log('   ⚠️  No se pudieron activar las señales');
            }

            let responseReceived = false;

            port.on('data', (data) => {
                console.log(`\n   🎉 ¡RESPUESTA RECIBIDA!`);
                console.log(`   📥 Datos: ${data.toString('hex')}`);
                responseReceived = true;
                port.close(() => resolve(true));
            });

            // Enviar comando de verificación
            console.log('   📤 Enviando comando de verificación...\n');
            const packet = Buffer.from('ef01ffffffff010007130000000000001b', 'hex');
            
            port.write(packet);

            setTimeout(() => {
                if (!responseReceived) {
                    console.log('   ⏱️  Sin respuesta\n');
                    port.close(() => resolve(false));
                }
            }, 3000);
        });
    });
}

async function testWithReset() {
    return new Promise((resolve) => {
        console.log('🔌 Método 2: Pulso de RESET (toggle DTR)\n');
        
        const port = new SerialPort({
            path: PORT,
            baudRate: BAUDRATE,
            dataBits: 8,
            stopBits: 1,
            parity: 'none',
            autoOpen: false
        });

        port.open(async (err) => {
            if (err) {
                console.log(`   ❌ Error: ${err.message}\n`);
                resolve(false);
                return;
            }

            console.log('   ✓ Puerto abierto');

            try {
                console.log('   🔧 Enviando pulso de reset...');
                await port.set({ dtr: false, rts: false });
                await sleep(100);
                await port.set({ dtr: true, rts: true });
                await sleep(500);
                console.log('   ✓ Pulso enviado');
            } catch (e) {
                console.log('   ⚠️  No se pudo enviar pulso');
            }

            let responseReceived = false;

            port.on('data', (data) => {
                console.log(`\n   🎉 ¡RESPUESTA RECIBIDA!`);
                console.log(`   📥 Datos: ${data.toString('hex')}`);
                responseReceived = true;
                port.close(() => resolve(true));
            });

            console.log('   📤 Enviando comando de verificación...\n');
            const packet = Buffer.from('ef01ffffffff010007130000000000001b', 'hex');
            
            port.write(packet);

            setTimeout(() => {
                if (!responseReceived) {
                    console.log('   ⏱️  Sin respuesta\n');
                    port.close(() => resolve(false));
                }
            }, 3000);
        });
    });
}

async function testMultipleCommands() {
    return new Promise((resolve) => {
        console.log('🔌 Método 3: Enviar múltiples comandos (despertar sensor)\n');
        
        const port = new SerialPort({
            path: PORT,
            baudRate: BAUDRATE,
            dataBits: 8,
            stopBits: 1,
            parity: 'none'
        });

        let responseReceived = false;

        port.on('open', async () => {
            console.log('   ✓ Puerto abierto');

            port.on('data', (data) => {
                console.log(`\n   🎉 ¡RESPUESTA RECIBIDA!`);
                console.log(`   📥 Datos: ${data.toString('hex')}`);
                responseReceived = true;
                port.close(() => resolve(true));
            });

            const packet = Buffer.from('ef01ffffffff010007130000000000001b', 'hex');
            
            console.log('   📤 Enviando comandos múltiples...');
            
            // Enviar el comando 5 veces seguidas
            for (let i = 0; i < 5; i++) {
                port.write(packet);
                await sleep(200);
            }
            
            console.log('   ✓ 5 comandos enviados\n');

            setTimeout(() => {
                if (!responseReceived) {
                    console.log('   ⏱️  Sin respuesta\n');
                    port.close(() => resolve(false));
                }
            }, 3000);
        });

        port.on('error', (err) => {
            console.log(`   ❌ Error: ${err.message}\n`);
            resolve(false);
        });
    });
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
    let success = false;

    success = await testWithSignals();
    if (success) {
        console.log('╔════════════════════════════════════════════════════════╗');
        console.log('║  ✅ ¡SENSOR ACTIVADO CON DTR/RTS!                     ║');
        console.log('╚════════════════════════════════════════════════════════╝');
        return;
    }

    await sleep(1000);

    success = await testWithReset();
    if (success) {
        console.log('╔════════════════════════════════════════════════════════╗');
        console.log('║  ✅ ¡SENSOR ACTIVADO CON RESET!                       ║');
        console.log('╚════════════════════════════════════════════════════════╝');
        return;
    }

    await sleep(1000);

    success = await testMultipleCommands();
    if (success) {
        console.log('╔════════════════════════════════════════════════════════╗');
        console.log('║  ✅ ¡SENSOR ACTIVADO CON COMANDOS MÚLTIPLES!          ║');
        console.log('╚════════════════════════════════════════════════════════╝');
        return;
    }

    console.log('╔════════════════════════════════════════════════════════╗');
    console.log('║  ❌ NINGÚN MÉTODO FUNCIONÓ                            ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    
    console.log('💡 Conclusión final:');
    console.log('   El sensor NO responde con ningún método de software.\n');
    console.log('🔌 ÚNICA SOLUCIÓN POSIBLE:');
    console.log('   El problema es la conexión física TX/RX.\n');
    console.log('   Pasos a seguir:');
    console.log('   1. Verifica que el cable AMARILLO (TX) del sensor');
    console.log('      esté conectado al pin RX del adaptador');
    console.log('   2. Verifica que el cable BLANCO (RX) del sensor');
    console.log('      esté conectado al pin TX del adaptador');
    console.log('   3. Si están así, INTERCÁMBIALOS y prueba al revés');
    console.log('   4. Si aún no funciona, el cable TX del sensor o');
    console.log('      el pin RX del adaptador pueden estar dañados\n');
}

main().catch(console.error);
