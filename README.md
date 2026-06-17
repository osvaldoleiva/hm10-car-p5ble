# Control Web Bluetooth para carro Arduino + HM-10

Proyecto HTML5/p5.js/p5.ble.js para controlar un carro con Arduino Uno, shield puente H y módulo BLE HM-10.

## GH Pages

https://osvaldoleiva.github.io/hm10-car-p5ble/index.html

## Archivos

- `index.html`: interfaz web.
- `style.css`: estilos.
- `sketch.js`: conexión BLE y envío de comandos.
- `arduino/hm10_car_controller/hm10_car_controller.ino`: firmware Arduino.

## Comandos enviados

- `F`: avanzar
- `B`: retroceder
- `L`: girar izquierda
- `R`: girar derecha
- `S`: detener

## Conexión HM-10 sugerida

- HM-10 VCC -> 5V del Arduino si tu breakout acepta 5V en VCC. Si tu módulo es puro, usa 3.3V.
- HM-10 GND -> GND Arduino
- HM-10 TXD -> Arduino pin 2
- HM-10 RXD <- Arduino pin 3 con divisor de voltaje de 5V a 3.3V

No conectes RX del HM-10 directo al TX de Arduino Uno sin verificar si tu placa HM-10 trae adaptación de nivel.

## Shield/motores

El sketch usa los pines típicos de tu código:

- Motor A dirección: D12
- Motor A PWM: D10
- Motor B dirección: D13
- Motor B PWM: D11
- Buzzer: D4

## Cómo ejecutar la web

Web Bluetooth requiere Chrome/Edge y HTTPS o localhost.

Opción rápida con Python:

```bash
cd hm10-car-p5ble
python3 -m http.server 8000
```

Luego abre:

```text
http://localhost:8000
```

En celular normalmente necesitas servirlo por HTTPS. Para probar rápido desde PC, usa Chrome/Edge en el computador con Bluetooth.

## UUID HM-10

La app usa los UUID BLE UART comunes del HM-10/CC2541:

- Servicio: `0000ffe0-0000-1000-8000-00805f9b34fb`
- Característica: `0000ffe1-0000-1000-8000-00805f9b34fb`

Si tu HM-10 usa otros UUID, cámbialos en `sketch.js`.
