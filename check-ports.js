// Script para listar puertos seriales disponibles
const { SerialPort } = require('serialport');

console.log('🔍 Buscando puertos seriales disponibles...\n');

SerialPort.list()
    .then(ports => {
        if (ports.length === 0) {
            console.log('❌ No se encontraron puertos seriales.');
            console.log('\n⚠️  Posibles causas:');
            console.log('  1. El sensor no está conectado');
            console.log('  2. Los drivers USB-UART no están instalados');
            console.log('  3. El cable USB está desconectado\n');
            return;
        }

        console.log(`✅ Se encontraron ${ports.length} puerto(s) serial(es):\n`);
        console.log('═══════════════════════════════════════════════════════════════');

        ports.forEach((port, index) => {
            console.log(`\n📌 Puerto #${index + 1}`);
            console.log('   ├─ Path:         ' + port.path);
            console.log('   ├─ Manufacturer: ' + (port.manufacturer || 'Desconocido'));
            console.log('   ├─ Serial:       ' + (port.serialNumber || 'N/A'));
            console.log('   ├─ PnP ID:       ' + (port.pnpId || 'N/A'));
            console.log('   └─ Vendor ID:    ' + (port.vendorId || 'N/A'));
        });

        console.log('\n═══════════════════════════════════════════════════════════════');
        console.log('\n💡 Recomendaciones:\n');
        
        // Buscar puertos comunes de Arduino/USB-UART
        const uartPorts = ports.filter(p => 
            p.manufacturer?.toLowerCase().includes('ch340') ||
            p.manufacturer?.toLowerCase().includes('ch341') ||
            p.manufacturer?.toLowerCase().includes('cp210') ||
            p.manufacturer?.toLowerCase().includes('ftdi') ||
            p.manufacturer?.toLowerCase().includes('prolific') ||
            p.manufacturer?.toLowerCase().includes('silicon') ||
            p.pnpId?.toLowerCase().includes('usb')
        );

        if (uartPorts.length > 0) {
            console.log('🎯 Puerto(s) USB-UART detectado(s):');
            uartPorts.forEach(port => {
                console.log(`   • ${port.path} (${port.manufacturer || 'USB Serial'})`);
            });
            console.log('\n   Estos son los puertos más probables para tu sensor AS608.');
        } else {
            console.log('ℹ️  No se detectaron adaptadores USB-UART conocidos.');
            console.log('   Prueba con cada puerto disponible.');
        }

        console.log('\n📝 Para usar un puerto en la aplicación:');
        console.log('   1. Edita el archivo server.js');
        console.log('   2. Busca la línea:');
        console.log('      const sensor = new FingerprintSensor(\'COM3\', 57600);');
        console.log('   3. Cambia \'COM3\' por el puerto correcto');
        console.log('   4. Reinicia el servidor con: npm start\n');

        // Crear sugerencia de configuración
        if (ports.length > 0) {
            console.log('🔧 Comando sugerido para server.js:\n');
            console.log(`   const sensor = new FingerprintSensor('${ports[0].path}', 57600);\n`);
        }
    })
    .catch(err => {
        console.error('❌ Error al listar puertos:', err.message);
        console.error('\n⚠️  Esto puede indicar:');
        console.error('  - Problemas con los drivers del sistema');
        console.error('  - Permisos insuficientes');
        console.error('  - Conflicto con otro software\n');
    });
