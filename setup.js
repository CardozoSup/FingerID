// Script de configuración para FingerID
const readline = require('readline');
const fs = require('fs');
const mysql = require('mysql2/promise');
const { SerialPort } = require('serialport');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function question(query) {
    return new Promise(resolve => rl.question(query, resolve));
}

async function testMySQLConnection(host, user, password) {
    try {
        const connection = await mysql.createConnection({
            host: host,
            user: user,
            password: password
        });
        await connection.end();
        return true;
    } catch (error) {
        return false;
    }
}

async function listSerialPorts() {
    try {
        const ports = await SerialPort.list();
        console.log('\n📌 Puertos seriales disponibles:');
        if (ports.length === 0) {
            console.log('   No se encontraron puertos seriales');
            return [];
        }
        ports.forEach((port, index) => {
            console.log(`   ${index + 1}. ${port.path}${port.manufacturer ? ' (' + port.manufacturer + ')' : ''}`);
        });
        return ports;
    } catch (error) {
        console.error('Error al listar puertos:', error.message);
        return [];
    }
}

async function setup() {
    console.log('╔════════════════════════════════════════════╗');
    console.log('║   🔐 FingerID - Asistente de Configuración ║');
    console.log('╚════════════════════════════════════════════╝\n');

    console.log('Este asistente te ayudará a configurar tu aplicación.\n');

    // Configuración de MySQL
    console.log('📊 CONFIGURACIÓN DE MYSQL\n');
    
    const dbHost = await question('Host de MySQL [localhost]: ') || 'localhost';
    const dbUser = await question('Usuario de MySQL [root]: ') || 'root';
    const dbPassword = await question('Contraseña de MySQL (dejar vacío si no tiene): ');
    const dbName = await question('Nombre de la base de datos [fingerid_db]: ') || 'fingerid_db';

    console.log('\n⏳ Probando conexión a MySQL...');
    const mysqlOk = await testMySQLConnection(dbHost, dbUser, dbPassword);
    
    if (!mysqlOk) {
        console.log('❌ No se pudo conectar a MySQL con las credenciales proporcionadas.');
        console.log('   Por favor, verifica:');
        console.log('   - Que MySQL esté instalado y corriendo');
        console.log('   - Que las credenciales sean correctas');
        console.log('   - Que el usuario tenga permisos adecuados\n');
        
        const continueAnyway = await question('¿Deseas continuar de todos modos? (s/n): ');
        if (continueAnyway.toLowerCase() !== 's') {
            console.log('\n❌ Configuración cancelada.');
            rl.close();
            return;
        }
    } else {
        console.log('✅ Conexión a MySQL exitosa!');
    }

    // Configuración del sensor
    console.log('\n👆 CONFIGURACIÓN DEL SENSOR AS608\n');
    
    const ports = await listSerialPorts();
    
    let sensorPort = 'COM3';
    if (ports.length > 0) {
        const portChoice = await question(`\nSelecciona el puerto del sensor (1-${ports.length}) o escribe el nombre [COM3]: `);
        if (portChoice && !isNaN(portChoice)) {
            const index = parseInt(portChoice) - 1;
            if (index >= 0 && index < ports.length) {
                sensorPort = ports[index].path;
            }
        } else if (portChoice) {
            sensorPort = portChoice;
        }
    } else {
        sensorPort = await question('Puerto del sensor [COM3]: ') || 'COM3';
    }
    
    const sensorBaudrate = await question('Baudrate del sensor [57600]: ') || '57600';

    // Configuración del servidor
    console.log('\n🌐 CONFIGURACIÓN DEL SERVIDOR\n');
    const serverPort = await question('Puerto del servidor web [3000]: ') || '3000';

    // Crear archivo .env
    const envContent = `# Configuración del Servidor
PORT=${serverPort}

# Configuración de la Base de Datos MySQL
DB_HOST=${dbHost}
DB_USER=${dbUser}
DB_PASSWORD=${dbPassword}
DB_NAME=${dbName}

# Configuración del Sensor AS608
SENSOR_PORT=${sensorPort}
SENSOR_BAUDRATE=${sensorBaudrate}
`;

    fs.writeFileSync('.env', envContent);
    console.log('\nℹ️  Recuerda que todas las variables de configuración ahora se leen desde el archivo .env');

    console.log('\n✅ Configuración guardada en .env');
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║        Configuración Completada! 🎉        ║');
    console.log('╚════════════════════════════════════════════╝\n');
    
    console.log('📋 Resumen de la configuración:');
    console.log(`   • MySQL: ${dbUser}@${dbHost}/${dbName}`);
    console.log(`   • Sensor: ${sensorPort} @ ${sensorBaudrate} bps`);
    console.log(`   • Servidor: http://localhost:${serverPort}\n`);

    console.log('Para iniciar la aplicación, ejecuta:');
    console.log('   npm start\n');

    console.log('O para desarrollo con auto-recarga:');
    console.log('   npm run dev\n');

    rl.close();
}

setup().catch(error => {
    console.error('Error durante la configuración:', error);
    rl.close();
    process.exit(1);
});
