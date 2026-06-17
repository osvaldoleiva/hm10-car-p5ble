#include <SoftwareSerial.h>

//===============================
// Pines

// Buzzer
const int buzzPin = 4;

// Motores - Shield puente H L298P/L298
const int ADirPin = 12;
const int pwmA = 10;

const int BDirPin = 13;
const int pwmB = 11;

// UART hacia HM-10
// HM-10 TXD -> Arduino pin 2
// HM-10 RXD <- Arduino pin 3, idealmente con divisor de voltaje 5V a 3.3V
const uint8_t bluRX_ardTXpin = 3; // Arduino TX hacia RX del HM-10
const uint8_t bluTX_ardRXpin = 2; // Arduino RX desde TX del HM-10

const int VELOCIDAD_RUEDAS = 255;
#define CONNECTION_DELAY 750

unsigned long time_now = 0;
unsigned long last_check = 0;
bool active = false;

SoftwareSerial bluetooth(bluTX_ardRXpin, bluRX_ardTXpin);

void avanzar() {
  analogWrite(pwmA, VELOCIDAD_RUEDAS);
  analogWrite(pwmB, VELOCIDAD_RUEDAS);

  digitalWrite(ADirPin, HIGH);
  digitalWrite(BDirPin, HIGH);
}

void retroceder() {
  analogWrite(pwmA, VELOCIDAD_RUEDAS);
  analogWrite(pwmB, VELOCIDAD_RUEDAS);

  digitalWrite(ADirPin, LOW);
  digitalWrite(BDirPin, LOW);
}

void girar_derecha() {
  analogWrite(pwmA, VELOCIDAD_RUEDAS);
  analogWrite(pwmB, VELOCIDAD_RUEDAS);

  digitalWrite(ADirPin, HIGH);
  digitalWrite(BDirPin, LOW);
}

void girar_izquierda() {
  analogWrite(pwmA, VELOCIDAD_RUEDAS);
  analogWrite(pwmB, VELOCIDAD_RUEDAS);

  digitalWrite(ADirPin, LOW);
  digitalWrite(BDirPin, HIGH);
}

void detener_motores() {
  analogWrite(pwmA, 0);
  analogWrite(pwmB, 0);
}

void manejar_comando(char letter) {
  Serial.print("Comando recibido: ");
  Serial.println(letter);

  if (letter == 'S') {
    detener_motores();
    active = false;
    return;
  }

  active = true;

  switch (letter) {
    case 'F':
      avanzar();
      break;
    case 'B':
      retroceder();
      break;
    case 'L':
      girar_izquierda();
      break;
    case 'R':
      girar_derecha();
      break;
    default:
      detener_motores();
      active = false;
      break;
  }
}

void manejar_conexion() {
  if (active && (time_now - last_check) > CONNECTION_DELAY) {
    detener_motores();
    active = false;
  }
}

void setup() {
  bluetooth.begin(9600);
  Serial.begin(9600);

  pinMode(buzzPin, OUTPUT);
  pinMode(ADirPin, OUTPUT);
  pinMode(pwmA, OUTPUT);
  pinMode(BDirPin, OUTPUT);
  pinMode(pwmB, OUTPUT);

  detener_motores();
  Serial.println("Carro HM-10 listo. Esperando comandos F/B/L/R/S...");
}

void loop() {
  time_now = millis();

  while (bluetooth.available()) {
    last_check = time_now;
    manejar_comando(bluetooth.read());
  }

  while (Serial.available()) {
    last_check = time_now;
    manejar_comando(Serial.read());
  }

  manejar_conexion();
}
