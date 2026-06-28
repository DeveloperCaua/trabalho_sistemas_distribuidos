import os
import time
from flask import Flask, jsonify, request

app = Flask(__name__)

# Rota padrão de negócio
@app.route('/processar', methods=['GET'])
def processar_dados():
    # Simula um processamento rápido de negócio
    dados = {
        "status": "Sucesso",
        "mensagem": "Dados processados pelo Microsserviço de Negócio!",
        "servidor_pod": os.environ.get("HOSTNAME", "Localhost") # Mostra qual Pod do K8s respondeu
    }
    return jsonify(dados), 200

# Rota de Teste de Estresse (Útil para o critério de StressChaos do trabalho)
@app.route('/estresse', methods=['GET'])
def induzir_estresse():
    # Loop pesado para forçar o uso de CPU quando o Chaos Mesh atacar
    tempo_fim = time.time() + 5  # Esfola a CPU por 5 segundos
    while time.time() < tempo_fim:
        _ = 12345 * 67890
    return jsonify({"mensagem": "Estresse de CPU finalizado no Pod!"}), 200

if __name__ == '__main__':
    # Roda na porta 5000, visível para o cluster
    app.run(host='0.0.0.0', port=5000)