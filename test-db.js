// Script para probar la conexión a MySQL
require('dotenv').config();
const mysql = require('mysql2/promise');

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
};

async function testConnection() {
    console.log('🔍 Probando conexión a MySQL...\n');
    console.log('Configuración:');
    console.log(`  Host: ${dbConfig.host}`);
    console.log(`  Usuario: ${dbConfig.user}`);
    console.log(`  Base de datos: ${dbConfig.database}\n`);

    try {
        // Intentar conectar
        const connection = await mysql.createConnection(dbConfig);
        console.log('✅ Conexión exitosa!\n');

        // Verificar que la tabla existe
        const [tables] = await connection.query('SHOW TABLES');
        console.log('📋 Tablas encontradas:');
        tables.forEach(table => {
            console.log(`  - ${Object.values(table)[0]}`);
        });

        // Verificar estructura de la tabla users
        if (tables.length > 0) {
            console.log('\n📊 Estructura de la tabla users:');
            const [columns] = await connection.query('DESCRIBE users');
            columns.forEach(col => {
                console.log(`  - ${col.Field} (${col.Type})`);
            });

            // Contar usuarios
            const [count] = await connection.query('SELECT COUNT(*) as total FROM users');
            console.log(`\n👥 Total de usuarios registrados: ${count[0].total}`);
        }

        await connection.end();
        console.log('\n✅ Todo está configurado correctamente!');
        console.log('Puedes iniciar la aplicación con: npm start\n');

    } catch (error) {
        console.error('❌ Error de conexión:', error.message);
        console.error('\n⚠️  Soluciones posibles:');
        console.error('  1. Verifica que MySQL esté corriendo');
        console.error('  2. Asegúrate de haber ejecutado el script database.sql');
    console.error(`  3. Verifica que el usuario sea "${process.env.DB_USER}" y la contraseña configurada en .env`);
        console.error('  4. Revisa el archivo DATABASE_SETUP.md para más información\n');
        process.exit(1);
    }
}

testConnection();
