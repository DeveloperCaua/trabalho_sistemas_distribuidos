const express = require('express');
const axios = require('axios');
const app = express();

// O K8s vai injetar a URL real do microsserviço aqui. Se não achar, usa localhost.
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';

// Configuração padrão de requisição com Timeout (200ms)
const clienteHttp = axios.create({
    baseURL: BACKEND_URL,
    timeout: 200 // Se o microsserviço demorar mais que isso, cancela (Mitiga o NetworkChaos)
});

app.get('/', async (req, res) => {
    let tentativas = 0;
    const maxTentativas = 2; // Tenta a primeira e, se falhar, faz 1 retry

    while (tentativas < maxTentativas) {
        try {
            tentativas++;
            // Faz a chamada para a rota '/processar' do microsserviço em Python
            const resposta = await clienteHttp.get('/processar');
            
            // Se der certo, responde o usuário imediatamente
            return res.status(200).send(`
                <h1>Dashboard - Monitoramento de Resiliência</h1>
                <p><strong>Status do Gateway:</strong> Online</p>
                <p><strong>Resposta do Microsserviço:</strong> ${resposta.data.mensagem || 'Sem mensagem'}</p>
                <p><strong>Respondido pelo Pod:</strong> ${resposta.data.servidor_pod || 'Desconhecido'}</p>
                <small>Tentativas realizadas: ${tentativas}</small>
            `);
        } catch (erro) {
            console.log(`[Tentativa ${tentativas} falhou] Erro de comunicação com o backend: ${erro.message}`);
            
            // Se esgotarem as tentativas, exibe uma resposta elegante de erro (Degradação Elegante)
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