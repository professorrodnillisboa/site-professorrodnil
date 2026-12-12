// =========================================================================
// Carrinho Autônomo com Web AI - ARDUINO CARRINHO (Sem fio, a bateria)
// =========================================================================
// Este Arduino fica no carrinho. Ele lê o sensor ultrassônico, envia os
// dados pelo rádio NRF24L01, e aguarda os comandos vindos pelo rádio para 
// ligar os motores da Ponte H.

#include <SPI.h>
#include <nRF24L01.h>
#include <RF24.h>

// Pinos do NRF24L01 no Carrinho
// Usamos CE = 2 e CSN = 3, pois os outros pinos estão ocupados
RF24 radio(2, 3); 

const byte addressBaseToCar[6] = "00001";
const byte addressCarToBase[6] = "00002";

// Pinos Sensor Ultrassônico
const int trigPin = 9;
const int echoPin = 10;

// Pinos Ponte H (Ex: L298N)
const int motorLeftFwd = 4;
const int motorLeftRev = 5;
const int motorRightFwd = 6;
const int motorRightRev = 7;

void setup() {
  // Inicialização de Pinos
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  
  pinMode(motorLeftFwd, OUTPUT);
  pinMode(motorLeftRev, OUTPUT);
  pinMode(motorRightFwd, OUTPUT);
  pinMode(motorRightRev, OUTPUT);
  
  stopMotors();

  // Inicialização do Rádio
  if (!radio.begin()) {
    // Se travar, verifique os fios do NRF24L01!
    while (1) {} 
  }
  
  radio.setPALevel(RF24_PA_MIN);
  
  // O Carrinho ESCUTA no endereço "BaseToCar" e ESCREVE no endereço "CarToBase"
  radio.openWritingPipe(addressCarToBase);
  radio.openReadingPipe(1, addressBaseToCar);
  
  radio.startListening();
}

void loop() {
  // 1. LER SENSOR E ENVIAR PARA A BASE (Via Rádio)
  float distance = readUltrasonic();
  
  radio.stopListening(); // Para de escutar ordens para poder falar
  radio.write(&distance, sizeof(distance));
  radio.startListening(); // Volta a escutar ordens da IA
  
  // 2. AGUARDAR COMANDO DA BASE
  // Cria um pequeno loop de espera ativa rápida para não atrasar o sensor
  unsigned long startWait = millis();
  while (millis() - startWait < 150) { 
    if (radio.available()) {
      char cmd;
      radio.read(&cmd, sizeof(cmd));
      
      // Executa os movimentos e trava o loop por alguns milissegundos
      if (cmd == 'F') {
        moveForward();
        delay(300); // Carrinho anda pra frente
        stopMotors();
      } 
      else if (cmd == 'R') {
        turnRight();
        delay(250); // CALIBRE: Tempo para girar 90º à direita
        stopMotors();
      }
      else if (cmd == 'L') {
        turnLeft();
        delay(250); // CALIBRE: Tempo para girar 90º à esquerda
        stopMotors();
      }
      break; // Sai do loop de espera após executar um comando
    }
  }
}

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

float readUltrasonic() {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  
  long duration = pulseIn(echoPin, HIGH, 30000); // Timeout 30ms
  
  if (duration == 0) {
    return 400.0;
  } else {
    return (duration / 2.0) * 0.0343;
  }
}

void moveForward() {
  digitalWrite(motorLeftFwd, HIGH);
  digitalWrite(motorLeftRev, LOW);
  digitalWrite(motorRightFwd, HIGH);
  digitalWrite(motorRightRev, LOW);
}

void turnRight() {
  digitalWrite(motorLeftFwd, HIGH);
  digitalWrite(motorLeftRev, LOW);
  digitalWrite(motorRightFwd, LOW);
  digitalWrite(motorRightRev, HIGH);
}

void turnLeft() {
  digitalWrite(motorLeftFwd, LOW);
  digitalWrite(motorLeftRev, HIGH);
  digitalWrite(motorRightFwd, HIGH);
  digitalWrite(motorRightRev, LOW);
}

void stopMotors() {
  digitalWrite(motorLeftFwd, LOW);
  digitalWrite(motorLeftRev, LOW);
  digitalWrite(motorRightFwd, LOW);
  digitalWrite(motorRightRev, LOW);
}
