// =========================================================================
// Carrinho Autônomo com Web AI - ARDUINO BASE (Conectado no PC/USB)
// =========================================================================
// Este Arduino funciona como uma "Antena USB". Ele recebe comandos do 
// navegador (Javascript) pela porta Serial e repassa via rádio NRF24L01
// para o carrinho. Ao mesmo tempo, escuta a distância enviada pelo 
// carrinho e escreve no Monitor Serial para o navegador ler.

#include <SPI.h>
#include <nRF24L01.h>
#include <RF24.h>

// Pinos do NRF24L01 na Base
// CE = 7, CSN = 8 (Pinos padrão, pode alterar se precisar)
RF24 radio(7, 8); 

// Endereços de comunicação (Devem ser iguais nos dois códigos, porém invertidos)
const byte addressBaseToCar[6] = "00001";
const byte addressCarToBase[6] = "00002";

void setup() {
  Serial.begin(9600);
  
  if (!radio.begin()) {
    Serial.println("ERRO: Modulo NRF24L01 nao encontrado na BASE!");
    while (1) {} // Trava aqui se der erro
  }
  
  // Configurações do Rádio
  radio.setPALevel(RF24_PA_MIN); // PA_MIN para testes próximos. Use PA_HIGH se a distância for grande.
  
  // A Base ESCUTA no endereço "CarToBase" e ESCREVE no endereço "BaseToCar"
  radio.openWritingPipe(addressBaseToCar);
  radio.openReadingPipe(1, addressCarToBase);
  
  radio.startListening(); // Base passa a maior parte do tempo escutando o sensor
}

void loop() {
  // 1. RECEBER DISTÂNCIA DO CARRINHO (Via Rádio) E ENVIAR PARA O PC (Via Serial)
  if (radio.available()) {
    float distance;
    radio.read(&distance, sizeof(distance));
    // Envia pro Javascript
    Serial.println(distance); 
  }
  
  // 2. RECEBER COMANDO DO PC (Via Serial/Navegador) E ENVIAR PARA O CARRINHO (Via Rádio)
  if (Serial.available() > 0) {
    char cmd = Serial.read();
    
    // Se for um comando válido (Frente, Esquerda, Direita)
    if (cmd == 'F' || cmd == 'L' || cmd == 'R') {
      radio.stopListening(); // Para de escutar o sensor rapidamente para poder falar
      
      radio.write(&cmd, sizeof(cmd)); // Envia o comando pro ar
      
      radio.startListening(); // Volta a escutar o sensor
    }
  }
}
