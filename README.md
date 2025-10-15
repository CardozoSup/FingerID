# FingerID - Sistema de Registro Dactilar

Sistema completo de registro de usuarios con huella dactilar usando el sensor AS608.

## 🚀 Características

- ✅ Registro de usuarios con nombre, correo y huella dactilar
- ✅ Almacenamiento en base de datos MySQL
- ✅ Interfaz web moderna y responsive
- ✅ Proceso guiado paso a paso para registro de huellas
- ✅ Listado de usuarios con búsqueda
- ✅ Eliminación de usuarios (base de datos y sensor)
- ✅ Soporte para sensor AS608 con USB-UART

## 📋 Requisitos

- Node.js (v14 o superior)
- MySQL Server (v5.7 o superior)
- Sensor dactilar AS608
- Adaptador USB a UART

## 🔧 Instalación

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar MySQL

**Credenciales configuradas:**
- Usuario: `root`
- Contraseña: `admin`
- Base de datos: `fingerid_db`

**Crear la base de datos:**

Ejecuta el script SQL proporcionado. Desde la línea de comandos:

```bash
mysql -u root -p < database.sql
```

Cuando te pida la contraseña, ingresa: `admin`

O desde MySQL Workbench: abre el archivo `database.sql` y ejecútalo.

📖 **Para más detalles**, consulta el archivo [DATABASE_SETUP.md](DATABASE_SETUP.md)

### 3. Configurar el puerto del sensor

Identifica el puerto COM de tu sensor AS608 (COM3, COM4, etc.) y actualízalo en `server.js`:

```javascript
const sensor = new FingerprintSensor('COM3', 57600);
```

Para ver los puertos disponibles en tu sistema, ejecuta:

```bash
node -e "const { SerialPort } = require('serialport'); SerialPort.list().then(ports => console.log(ports));"
```

### 4. Iniciar el servidor

```bash
npm start
```

O con auto-recarga para desarrollo:

```bash
npm run dev
```

## 🌐 Uso

Una vez iniciado el servidor, abre tu navegador en:

- **Registro de usuarios**: http://localhost:3000
- **Lista de usuarios**: http://localhost:3000/users

### Proceso de Registro

1. Ingresa el nombre y correo del usuario
2. Haz clic en "Registrar Usuario"
3. Sigue los pasos en pantalla:
   - Coloca el dedo en el sensor
   - Retira el dedo
   - Coloca el mismo dedo nuevamente
4. El sistema procesará y guardará la huella automáticamente

## 📁 Estructura del Proyecto

```
fingerid/
├── server.js           # Servidor Express principal
├── database.js         # Módulo de base de datos MySQL
├── fingerprint.js      # Módulo para sensor AS608
├── package.json        # Dependencias del proyecto
├── public/
│   ├── register.html   # Interfaz de registro
│   └── users.html      # Interfaz de usuarios
└── README.md          # Este archivo
```

## 🔌 API Endpoints

### GET /api/sensor/status
Obtiene el estado del sensor y proceso de registro.

### GET /api/sensor/ports
Lista los puertos seriales disponibles.

### GET /api/fingerprint/next-id
Obtiene el próximo ID de huella disponible.

### POST /api/enroll
Registra un nuevo usuario con su huella.
```json
{
  "name": "Juan Pérez",
  "email": "juan@example.com"
}
```

### GET /api/users
Obtiene todos los usuarios registrados.

### GET /api/users/:id
Obtiene un usuario específico por ID.

### DELETE /api/users/:id
Elimina un usuario y su huella del sensor.

### POST /api/verify
Verifica una huella contra la base de datos.

## ⚙️ Configuración del Sensor AS608

- **Baudrate**: 57600 (predeterminado)
- **Dirección**: 0xFFFFFFFF (predeterminado)
- **Puerto**: Configurable en `server.js`

## 🛠️ Solución de Problemas

### El sensor no se conecta

1. Verifica que el sensor esté correctamente conectado al USB
2. Comprueba el puerto COM en el Administrador de Dispositivos (Windows)
3. Asegúrate de que ningún otro programa esté usando el puerto serial
4. Verifica que los drivers del adaptador USB-UART estén instalados

### Error de base de datos

1. Verifica que MySQL esté corriendo
2. Comprueba las credenciales en `database.js`
3. Asegúrate de que el usuario tenga permisos para crear bases de datos

### La aplicación inicia pero no puede registrar huellas

1. Verifica el puerto COM del sensor
2. Comprueba el baudrate (debe ser 57600 para AS608)
3. Revisa la consola del servidor para ver mensajes de error

## 📝 Notas

- Las huellas se almacenan en la memoria interna del sensor AS608
- La base de datos guarda la información del usuario y el ID de la huella
- El sensor AS608 puede almacenar hasta 127 o 255 huellas (según el modelo)
- Los templates de huella se guardan en el sensor, no en la base de datos

## 🔐 Seguridad

- Cambia las credenciales predeterminadas de MySQL
- Considera implementar autenticación para el acceso web
- Usa HTTPS en producción
- No expongas el servidor directamente a internet sin medidas de seguridad

## 📄 Licencia

ISC

## 👨‍💻 Desarrollo

Para contribuir al proyecto:

1. Fork el repositorio
2. Crea una rama para tu feature
3. Haz commit de tus cambios
4. Push a la rama
5. Crea un Pull Request

---

**¡Listo para usar! 🎉**
