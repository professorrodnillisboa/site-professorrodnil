// Carrinho Autônomo com Web AI - Código Base Arduino
// O cérebro (IA) fica no site, este código apenas repassa as percepções (sensores) e reage aos comandos (motores).

const int trigPin = 9;
const int echoPin = 10;

// Pinos Ponte H (Ex: L298N) - Ajuste para o seu projeto
const int motorLeftFwd = 4;
const int motorLeftRev = 5;
const int motorRightFwd = 6;
const int motorRightRev = 7;

void setup() {
  Serial.begin(9600);
  
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  
  pinMode(motorLeftFwd, OUTPUT);
  pinMode(motorLeftRev, OUTPUT);
  pinMode(motorRightFwd, OUTPUT);
  pinMode(motorRightRev, OUTPUT);
  
  // Garante motores parados
  stopMotors();
}

void loop() {
  // 1. Ler Sensor Ultrassônico
  long duration;
  float distance;
  
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  
  duration = pulseIn(echoPin, HIGH, 30000); // Timeout 30ms
  
  if (duration == 0) {
    distance = 400.0; // Valor alto caso não encontre parede
  } else {
    distance = (duration / 2.0) * 0.0343; // Conversão para cm
  }
  
  // Envia a leitura em Float para o Monitor Serial (e logo, para o Javascript)
  Serial.println(distance);
  
  // 2. Receber Comando da IA (Navegador)
  // O fluxo funciona em passos. A IA decide, manda um comando, o Arduino executa o "passo" e para, mandando o próximo sensor.
  if (Serial.available() > 0) {
    char cmd = Serial.read();
    
    if (cmd == 'F') {
      moveForward();
      delay(300); // 300ms de movimento. O carrinho anda um bloquinho para frente.
      stopMotors();
    } 
    else if (cmd == 'R') {
      turnRight();
      delay(250); // 250ms - VOCÊ DEVE CALIBRAR ESTE VALOR para o seu carrinho girar exatos 90 graus para a Direita.
      stopMotors();
    }
    else if (cmd == 'L') {
      turnLeft();
      delay(250); // VOCÊ DEVE CALIBRAR ESTE VALOR para o seu carrinho girar exatos 90 graus para a Esquerda.
      stopMotors();
    }
  }
  
  delay(100); // Frequência do loop para não sobrecarregar a comunicação serial
}

// Funções de Controle dos Motores
void moveForward() {
  digitalWrite(motorLeftFwd, HIGH);
  digitalWrite(motorLeftRev, LOW);
  digitalWrite(motorRightFwd, HIGH);
  digitalWrite(motorRightRev, LOW);
}

void turnRight() {
  // Para virar à direita no eixo, a roda esquerda vai para frente e a direita para trás.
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
