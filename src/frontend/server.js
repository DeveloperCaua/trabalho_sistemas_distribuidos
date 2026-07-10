const express = require('express');
const axios = require('axios');
const app = express();

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';

const clienteHttp = axios.create({
    baseURL: BACKEND_URL,
    timeout: 200
});

app.get('/', async (req, res) => {
    let tentativas = 0;
    const maxTentativas = 2;

    while (tentativas < maxTentativas) {
        try {
            tentativas++;
            const resposta = await clienteHttp.get('/processar');
            
            return res.status(200).send(`
                <h1>Dashboard - Monitoramento de Resiliência</h1>
                <p><strong>Status do Gateway:</strong> Online</p>
                <p><strong>Resposta do Microsserviço:</strong> ${resposta.data.mensagem || 'Sem mensagem'}</p>
                <p><strong>Respondido pelo Pod:</strong> ${resposta.data.servidor_pod || 'Desconhecido'}</p>
                <small>Tentativas realizadas: ${tentativas}</small>
            `);
        } catch (erro) {
            console.log(`[Tentativa ${tentativas} falhou] Erro de comunicação com o backend: ${erro.message}`);
            
            if (tentativas >= maxTentativas) {
                return res.status(200).send(`
                    <h1>Dashboard - Monitoramento de Resiliência</h1>
                    <p><strong>Status do Gateway:</strong> <span style="color: orange;">Degradado (Instabilidade detectada)</span></p>
                    <p style="color: red;"><strong>Erro:</strong> O microsserviço de negócio demorou para responder ou está fora do ar.</p>
                    <p><em>Mecanismo de Proteção: Timeout de 200ms ativado com ${maxTentativas} retentativas.</em></p>
                `);
            }
        }
    }
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Frontend/Gateway rodando e escutando na porta ${PORT}`);
});