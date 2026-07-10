import os
import time
from flask import Flask, jsonify, request

app = Flask(__name__)

# Rota padrão de negócio
@app.route('/processar', methods=['GET'])
def processar_dados():
    dados = {
        "status": "Sucesso",
        "mensagem": "Dados processados pelo Microsserviço de Negócio!",
        "servidor_pod": os.environ.get("HOSTNAME", "Localhost") 
    }
    return jsonify(dados), 200

@app.route('/estresse', methods=['GET'])
def induzir_estresse():
    tempo_fim = time.time() + 5
    while time.time() < tempo_fim:
        _ = 12345 * 67890
    return jsonify({"mensagem": "Estresse de CPU finalizado no Pod!"}), 200

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)