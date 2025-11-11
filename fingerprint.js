const { SerialPort } = require('serialport');

class FingerprintSensor {
    constructor(portName, baudRate) {
        require('dotenv').config();
        this.port = null;
        this.portName = portName || process.env.SENSOR_PORT || 'COM3';
        this.baudRate = baudRate || parseInt(process.env.SENSOR_BAUDRATE) || 57600;
        this.isConnected = false;
        this.buffer = Buffer.alloc(0);
        this.currentCommand = null;
        this.commandCallback = null;
        
        // Comandos del sensor AS608
        this.COMMANDS = {
            VERIFY_PASSWORD: 0x13,
            GET_IMAGE: 0x01,
            IMAGE_TO_TZ: 0x02,
            CREATE_MODEL: 0x05,
            STORE_MODEL: 0x06,
            SEARCH: 0x04,
            DELETE_MODEL: 0x0C,
            EMPTY_DATABASE: 0x0D,
            TEMPLATE_COUNT: 0x1D
        };
        
        // Paquetes
        this.PACKET_START = 0xEF01;
        this.PACKET_TYPE = {
            COMMAND: 0x01,
            DATA: 0x02,
            ACK: 0x07,
            END_DATA: 0x08
        };
        
        // Address por defecto
        this.address = 0xFFFFFFFF;
    }

    async connect() {
        try {
            this.port = new SerialPort({
                path: this.portName,
                baudRate: this.baudRate,
                dataBits: 8,
                stopBits: 1,
                parity: 'none'
            });

            return new Promise((resolve, reject) => {
                this.port.on('open', async () => {
                    console.log(`✓ Conectado al sensor en ${this.portName} @ ${this.baudRate} bps`);
                    this.isConnected = true;
                    
                    // Configurar el manejo de datos
                    this.port.on('data', (data) => {
                        console.log('📥 Datos recibidos del sensor:', data.toString('hex'));
                        this.handleData(data);
                    });
                    
                    // Esperar un momento antes de verificar conexión
                    await this.sleep(500);
                    
                    // Intentar verificar contraseña del sensor
                    try {
                        console.log('🔐 Verificando comunicación con el sensor...');
                        const response = await this.sendCommand(this.COMMANDS.VERIFY_PASSWORD, [0x00, 0x00, 0x00, 0x00]);
                        if (response.success) {
                            console.log('✅ Comunicación con el sensor verificada');
                        } else {
                            console.warn('⚠️  El sensor responde pero la verificación falló (código:', response.confirmationCode + ')');
                        }
                    } catch (verifyError) {
                        console.warn('⚠️  No se pudo verificar la comunicación:', verifyError.message);
                        console.warn('   El sensor está conectado pero puede no estar respondiendo correctamente');
                    }
                    
                    resolve(true);
                });

                this.port.on('error', (err) => {
                    console.error('Error en el puerto serial:', err);
                    this.isConnected = false;
                    reject(err);
                });
            });
        } catch (error) {
            console.error('Error al conectar con el sensor:', error);
            throw error;
        }
    }

    handleData(data) {
        // Agregar datos al buffer
        this.buffer = Buffer.concat([this.buffer, data]);
        
        // Intentar procesar paquete completo
        while (this.buffer.length >= 12) { // Mínimo tamaño de paquete
            // Buscar inicio de paquete
            if (this.buffer[0] === 0xEF && this.buffer[1] === 0x01) {
                const length = (this.buffer[7] << 8) | this.buffer[8];
                const totalLength = 9 + length;
                
                if (this.buffer.length >= totalLength) {
                    const packet = this.buffer.slice(0, totalLength);
                    this.buffer = this.buffer.slice(totalLength);
                    this.processPacket(packet);
                } else {
                    break; // Esperar más datos
                }
            } else {
                this.buffer = this.buffer.slice(1);
            }
        }
    }

    processPacket(packet) {
        const confirmationCode = packet[9];
        
        if (this.commandCallback) {
            this.commandCallback({
                success: confirmationCode === 0x00,
                confirmationCode: confirmationCode,
                data: packet.slice(10, packet.length - 2)
            });
        }
    }

    createPacket(command, data = []) {
        const length = data.length + 3;
        const packet = Buffer.alloc(9 + length);
        
        // Header
        packet.writeUInt16BE(this.PACKET_START, 0);
        packet.writeUInt32BE(this.address, 2);
        packet.writeUInt8(this.PACKET_TYPE.COMMAND, 6);
        packet.writeUInt16BE(length, 7);
        packet.writeUInt8(command, 9);
        
        // Data
        for (let i = 0; i < data.length; i++) {
            packet.writeUInt8(data[i], 10 + i);
        }
        
        // Checksum
        let checksum = this.PACKET_TYPE.COMMAND + (length >> 8) + (length & 0xFF) + command;
        for (let val of data) {
            checksum += val;
        }
        packet.writeUInt16BE(checksum & 0xFFFF, 9 + length - 2);
        
        return packet;
    }

    sendCommand(command, data = []) {
        return new Promise((resolve, reject) => {
            if (!this.isConnected) {
                reject(new Error('Sensor no conectado'));
                return;
            }

            this.commandCallback = (response) => {
                this.commandCallback = null;
                resolve(response);
            };

            const packet = this.createPacket(command, data);
            console.log('📤 Enviando comando:', packet.toString('hex'));
            
            this.port.write(packet, (err) => {
                if (err) {
                    this.commandCallback = null;
                    reject(err);
                }
            });

            // Timeout aumentado a 10 segundos
            setTimeout(() => {
                if (this.commandCallback) {
                    this.commandCallback = null;
                    console.error('⏱️  Timeout: No se recibió respuesta del sensor');
                    reject(new Error('Timeout esperando respuesta del sensor'));
                }
            }, 10000);
        });
    }

    async captureFingerprint() {
        const response = await this.sendCommand(this.COMMANDS.GET_IMAGE);
        return response.success;
    }

    async generateCharacteristics(bufferNumber = 1) {
        const response = await this.sendCommand(this.COMMANDS.IMAGE_TO_TZ, [bufferNumber]);
        return response.success;
    }

    async createTemplate() {
        const response = await this.sendCommand(this.COMMANDS.CREATE_MODEL);
        return response.success;
    }

    async storeTemplate(location) {
        const response = await this.sendCommand(this.COMMANDS.STORE_MODEL, [1, (location >> 8) & 0xFF, location & 0xFF]);
        return response.success;
    }

    async searchFingerprint() {
        const response = await this.sendCommand(this.COMMANDS.SEARCH, [1, 0, 0, 0, 200]);
        if (response.success && response.data.length >= 4) {
            const pageId = (response.data[0] << 8) | response.data[1];
            const score = (response.data[2] << 8) | response.data[3];
            return { found: true, id: pageId, score: score };
        }
        return { found: false };
    }

    async deleteFingerprint(location) {
        const response = await this.sendCommand(this.COMMANDS.DELETE_MODEL, [(location >> 8) & 0xFF, location & 0xFF, 0, 1]);
        return response.success;
    }

    async enrollFingerprint(location) {
        console.log('Paso 1: Coloca el dedo en el sensor...');
        
        // Primera captura
        let attempts = 0;
        while (attempts < 10) {
            if (await this.captureFingerprint()) {
                console.log('✓ Primera imagen capturada');
                break;
            }
            attempts++;
            await this.sleep(500);
        }
        
        if (attempts === 10) {
            throw new Error('No se pudo capturar la huella');
        }

        if (!await this.generateCharacteristics(1)) {
            throw new Error('Error al generar características (buffer 1)');
        }

        console.log('Paso 2: Retira el dedo...');
        await this.sleep(2000);

        console.log('Paso 3: Coloca el mismo dedo nuevamente...');
        
        // Segunda captura
        attempts = 0;
        while (attempts < 10) {
            if (await this.captureFingerprint()) {
                console.log('✓ Segunda imagen capturada');
                break;
            }
            attempts++;
            await this.sleep(500);
        }

        if (attempts === 10) {
            throw new Error('No se pudo capturar la segunda huella');
        }

        if (!await this.generateCharacteristics(2)) {
            throw new Error('Error al generar características (buffer 2)');
        }

        console.log('Paso 4: Creando template...');
        if (!await this.createTemplate()) {
            throw new Error('Error al crear template');
        }

        console.log('Paso 5: Guardando en memoria...');
        if (!await this.storeTemplate(location)) {
            throw new Error('Error al guardar template');
        }

        console.log('✓ Huella registrada exitosamente en la posición', location);
        return true;
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async disconnect() {
        if (this.port && this.isConnected) {
            await this.port.close();
            this.isConnected = false;
            console.log('✓ Desconectado del sensor');
        }
    }

    async listAvailablePorts() {
        const ports = await SerialPort.list();
        return ports;
    }
}

module.exports = FingerprintSensor;
