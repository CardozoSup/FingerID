
require('dotenv').config();
const mysql = require('mysql2/promise');

// Configuración de la conexión a MySQL usando variables de entorno
const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
};

// Crear el pool de conexiones
let pool;

async function initDatabase() {
    try {
        // Crear el pool con la base de datos
        pool = mysql.createPool(dbConfig);

        // Verificar la conexión
        const connection = await pool.getConnection();
        console.log('✓ Conectado a la base de datos MySQL');
        connection.release();

        return true;
    } catch (error) {
        console.error('Error al conectar con la base de datos:', error.message);
        console.error('Asegúrate de que:');
        console.error('  1. MySQL esté corriendo');
        console.error('  2. La base de datos "fingerid_db" exista (ejecuta database.sql)');
        console.error('  3. Las credenciales sean correctas (usuario: root, password: admin)');
        throw error;
    }
}

// Funciones CRUD para usuarios
async function createUser(name, email, fingerprintId, fingerprintTemplate) {
    try {
        const [result] = await pool.query(
            'INSERT INTO users (name, email, fingerprint_id, fingerprint_template) VALUES (?, ?, ?, ?)',
            [name, email, fingerprintId, fingerprintTemplate]
        );
        return { id: result.insertId, name, email, fingerprintId };
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            throw new Error('El correo o ID de huella ya está registrado');
        }
        throw error;
    }
}

async function getAllUsers() {
    try {
        const [rows] = await pool.query(
            'SELECT id, name, email, fingerprint_id, created_at FROM users ORDER BY created_at DESC'
        );
        return rows;
    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        throw error;
    }
}

async function getUserById(id) {
    try {
        const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
        return rows[0];
    } catch (error) {
        console.error('Error al obtener usuario:', error);
        throw error;
    }
}

async function getUserByFingerprintId(fingerprintId) {
    try {
        const [rows] = await pool.query('SELECT * FROM users WHERE fingerprint_id = ?', [fingerprintId]);
        return rows[0];
    } catch (error) {
        console.error('Error al obtener usuario por huella:', error);
        throw error;
    }
}

async function deleteUser(id) {
    try {
        const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
        return result.affectedRows > 0;
    } catch (error) {
        console.error('Error al eliminar usuario:', error);
        throw error;
    }
}

async function getNextAvailableFingerprintId() {
    try {
        const [rows] = await pool.query('SELECT MAX(fingerprint_id) as max_id FROM users');
        return (rows[0].max_id || 0) + 1;
    } catch (error) {
        console.error('Error al obtener siguiente ID:', error);
        return 1;
    }
}

module.exports = {
    initDatabase,
    createUser,
    getAllUsers,
    getUserById,
    getUserByFingerprintId,
    deleteUser,
    getNextAvailableFingerprintId
};
