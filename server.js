const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./database');
const FingerprintSensor = require('./fingerprint');

require('dotenv').config();
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Inicializar el sensor usando variables de entorno
const sensor = new FingerprintSensor(process.env.SENSOR_PORT || 'COM5', parseInt(process.env.SENSOR_BAUDRATE) || 57600);
let sensorConnected = false;
let enrollmentInProgress = false;
let currentEnrollmentStep = 0;

// Inicializar la aplicación
async function initApp() {
    try {
        // Inicializar base de datos
        await db.initDatabase();
        
        // Intentar conectar con el sensor
        try {
            await sensor.connect();
            sensorConnected = true;
        } catch (error) {
            console.warn('⚠ No se pudo conectar con el sensor. La aplicación funcionará sin el sensor.');
            console.warn('Error:', error.message);
        }
        
        console.log('✓ Aplicación inicializada correctamente');
    } catch (error) {
        console.error('Error al inicializar la aplicación:', error);
        process.exit(1);
    }
}

// ==================== RUTAS ====================

// Página principal - Registro
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

// Página de usuarios
app.get('/users', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'users.html'));
});

// Página de verificación
app.get('/verify', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'verify.html'));
});

// Estado del sensor
app.get('/api/sensor/status', (req, res) => {
    res.json({
        connected: sensorConnected,
        enrollmentInProgress: enrollmentInProgress,
        currentStep: currentEnrollmentStep
    });
});

// Listar puertos disponibles
app.get('/api/sensor/ports', async (req, res) => {
    try {
        const ports = await sensor.listAvailablePorts();
        res.json({
            success: true,
            ports: ports.map(p => ({
                path: p.path,
                manufacturer: p.manufacturer,
                serialNumber: p.serialNumber
            }))
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Obtener siguiente ID de huella disponible
app.get('/api/fingerprint/next-id', async (req, res) => {
    try {
        const nextId = await db.getNextAvailableFingerprintId();
        res.json({
            success: true,
            fingerprintId: nextId
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Registrar huella y usuario
app.post('/api/enroll', async (req, res) => {
    const { name, email } = req.body;
    
    if (!name || !email) {
        return res.status(400).json({
            success: false,
            error: 'Nombre y correo son requeridos'
        });
    }

    if (!sensorConnected) {
        return res.status(503).json({
            success: false,
            error: 'Sensor no conectado'
        });
    }

    if (enrollmentInProgress) {
        return res.status(409).json({
            success: false,
            error: 'Ya hay un registro en progreso'
        });
    }

    try {
        enrollmentInProgress = true;
        currentEnrollmentStep = 0;

        // Obtener siguiente ID disponible
        const fingerprintId = await db.getNextAvailableFingerprintId();
        
        currentEnrollmentStep = 1;
        
        // Registrar huella en el sensor
        await sensor.enrollFingerprint(fingerprintId);
        
        currentEnrollmentStep = 2;
        
        // Guardar en la base de datos
        const user = await db.createUser(name, email, fingerprintId, null);
        
        enrollmentInProgress = false;
        currentEnrollmentStep = 0;
        
        res.json({
            success: true,
            message: 'Usuario registrado exitosamente',
            user: user
        });
    } catch (error) {
        enrollmentInProgress = false;
        currentEnrollmentStep = 0;
        
        console.error('Error en el registro:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Obtener todos los usuarios
app.get('/api/users', async (req, res) => {
    try {
        const users = await db.getAllUsers();
        res.json({
            success: true,
            users: users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Obtener un usuario por ID
app.get('/api/users/:id', async (req, res) => {
    try {
        const user = await db.getUserById(req.params.id);
        if (user) {
            res.json({
                success: true,
                user: user
            });
        } else {
            res.status(404).json({
                success: false,
                error: 'Usuario no encontrado'
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Eliminar usuario
app.delete('/api/users/:id', async (req, res) => {
    try {
        const user = await db.getUserById(req.params.id);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'Usuario no encontrado'
            });
        }

        // Eliminar huella del sensor si está conectado
        if (sensorConnected) {
            try {
                await sensor.deleteFingerprint(user.fingerprint_id);
            } catch (error) {
                console.warn('No se pudo eliminar la huella del sensor:', error.message);
            }
        }

        // Eliminar de la base de datos
        const deleted = await db.deleteUser(req.params.id);
        
        if (deleted) {
            res.json({
                success: true,
                message: 'Usuario eliminado exitosamente'
            });
        } else {
            res.status(500).json({
                success: false,
                error: 'Error al eliminar usuario'
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Verificar huella (escaneo único)
app.post('/api/verify', async (req, res) => {
    if (!sensorConnected) {
        return res.status(503).json({
            success: false,
            error: 'Sensor no conectado'
        });
    }

    try {
        // Capturar huella
        const captured = await sensor.captureFingerprint();
        if (!captured) {
            return res.json({
                success: false,
                error: 'No se pudo capturar la huella'
            });
        }

        // Generar características
        await sensor.generateCharacteristics(1);

        // Buscar en la base de datos del sensor
        const result = await sensor.searchFingerprint();
        
        if (result.found) {
            // Buscar usuario en la base de datos
            const user = await db.getUserByFingerprintId(result.id);
            
            if (user) {
                res.json({
                    success: true,
                    found: true,
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email
                    },
                    score: result.score
                });
            } else {
                res.json({
                    success: true,
                    found: false,
                    message: 'Huella encontrada en el sensor pero no en la base de datos'
                });
            }
        } else {
            res.json({
                success: true,
                found: false,
                message: 'Huella no encontrada'
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Verificar huella de forma continua (solo intenta capturar, no bloquea)
app.get('/api/verify/scan', async (req, res) => {
    if (!sensorConnected) {
        return res.json({
            success: false,
            scanning: false,
            error: 'Sensor no conectado'
        });
    }

    try {
        // Intentar capturar huella (sin esperar mucho tiempo)
        const captured = await sensor.captureFingerprint().catch(() => false);
        
        if (!captured) {
            return res.json({
                success: true,
                scanning: true,
                fingerDetected: false
            });
        }

        // Generar características
        await sensor.generateCharacteristics(1);

        // Buscar en la base de datos del sensor
        const result = await sensor.searchFingerprint();
        
        if (result.found) {
            // Buscar usuario en la base de datos
            const user = await db.getUserByFingerprintId(result.id);
            
            if (user) {
                return res.json({
                    success: true,
                    scanning: true,
                    fingerDetected: true,
                    found: true,
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email
                    },
                    score: result.score
                });
            }
        }
        
        res.json({
            success: true,
            scanning: true,
            fingerDetected: true,
            found: false,
            message: 'Huella no reconocida'
        });
        
    } catch (error) {
        res.json({
            success: true,
            scanning: true,
            fingerDetected: false,
            error: error.message
        });
    }
});

// Manejo de cierre
process.on('SIGINT', async () => {
    console.log('\nCerrando aplicación...');
    if (sensorConnected) {
        await sensor.disconnect();
    }
    process.exit(0);
});

// Iniciar servidor
initApp().then(() => {
    app.listen(PORT, () => {
        console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
        console.log(`📝 Registro: http://localhost:${PORT}`);
        console.log(`👥 Usuarios: http://localhost:${PORT}/users`);
    });
});
