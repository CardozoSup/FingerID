# 🔧 Instrucciones de Instalación de la Base de Datos

## Opción 1: Desde MySQL Workbench

1. Abre MySQL Workbench
2. Conecta con tu servidor MySQL (usuario: `root`, password: `admin`)
3. Ve a `File` → `Open SQL Script`
4. Selecciona el archivo `database.sql`
5. Haz clic en el botón ⚡ (Execute) o presiona `Ctrl+Shift+Enter`
6. Verifica que aparezca el mensaje "Base de datos creada exitosamente"

## Opción 2: Desde la línea de comandos

### Windows (PowerShell o CMD):

```bash
mysql -u root -p < database.sql
```

Cuando te pida la contraseña, ingresa: `admin`

### Si MySQL no está en el PATH, usa la ruta completa:

```bash
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < database.sql
```

## Opción 3: Desde el cliente MySQL

1. Abre el cliente MySQL:
   ```bash
   mysql -u root -p
   ```

2. Ingresa la contraseña: `admin`

3. Ejecuta el script:
   ```sql
   source database.sql
   ```
   O en Windows:
   ```sql
   \. database.sql
   ```

## Verificar la instalación

Después de ejecutar el script, verifica que la base de datos se creó correctamente:

```sql
SHOW DATABASES;
USE fingerid_db;
SHOW TABLES;
DESCRIBE users;
```

Deberías ver:
- Una base de datos llamada `fingerid_db`
- Una tabla llamada `users`
- Columnas: id, name, email, fingerprint_id, fingerprint_template, created_at, updated_at

## Estructura de la tabla `users`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | INT | ID único del usuario (auto-incremental) |
| name | VARCHAR(255) | Nombre completo del usuario |
| email | VARCHAR(255) | Correo electrónico (único) |
| fingerprint_id | INT | ID de la huella en el sensor (único) |
| fingerprint_template | BLOB | Template de la huella (opcional) |
| created_at | TIMESTAMP | Fecha y hora de registro |
| updated_at | TIMESTAMP | Fecha y hora de última actualización |

## Credenciales configuradas

- **Usuario**: root
- **Contraseña**: admin
- **Base de datos**: fingerid_db
- **Host**: localhost

## Solución de problemas

### Error: "Access denied for user 'root'@'localhost'"

Verifica que la contraseña sea correcta. Si necesitas cambiar la contraseña de MySQL:

1. Abre MySQL como administrador:
   ```bash
   mysql -u root -p
   ```

2. Cambia la contraseña:
   ```sql
   ALTER USER 'root'@'localhost' IDENTIFIED BY 'admin';
   FLUSH PRIVILEGES;
   ```

### Error: "Unknown database 'fingerid_db'"

El script debe crear la base de datos automáticamente. Si no se creó, ejecuta manualmente:

```sql
CREATE DATABASE fingerid_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### Error al conectar desde la aplicación

Verifica que las credenciales en `database.js` coincidan:
```javascript
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'admin',
    database: 'fingerid_db'
};
```

## Siguiente paso

Una vez creada la base de datos, puedes iniciar la aplicación:

```bash
npm start
```

La aplicación estará disponible en: http://localhost:3000
