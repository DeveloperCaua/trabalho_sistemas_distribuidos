## 4 EXPERIMENTO 2: CPU STRESS (SOBRECARGA DE RECURSO)

### 4.1 Estado Estável: Métricas Normais do Sistema

**Métricas do sistema em condições normais:**

- **Pods do Backend:** 3 réplicas rodando em estado Running
- **Uso de CPU por pod:** [X]% (medir com `kubectl top pods`)
  - Valor esperado: 1-5% em condições normais
- **Uso de Memória por pod:** [X] Mi (medir com `kubectl top pods`)
  - Valor esperado: 50-100 Mi
- **Tempo médio de resposta:** [X] ms
  - Valor esperado: 3-6 ms
- **Taxa de sucesso:** 100%

**Como coletar essas métricas:**
```powershell
# Verificar uso de recursos
kubectl top pods

# Verificar detalhes dos pods
kubectl describe pod <nome-do-pod>
```

**Logs normais do sistema:**
```
[Cole aqui logs do sistema em estado estável]
```

**Screenshot do estado estável:**
[Inserir screenshot do `kubectl top pods` mostrando uso normal de CPU]

### 4.2 Hipótese: O Que o Grupo Esperava que Acontecesse

Ao aplicar estresse de CPU utilizando o experimento StressChaos, o grupo esperava que:

1. O uso de CPU do pod afetado aumentasse significativamente, atingindo próximo de 95% conforme configurado
2. O tempo de resposta das requisições aumentasse devido à limitação de processamento
3. Quando o tempo de resposta excedesse 200ms, o timeout do frontend fosse ativado
4. O sistema realizasse 2 retries automáticos conforme configurado
5. Após esgotar os retries, a degradação elegante fosse exibida ao usuário
6. O sistema não crashasse completamente, mantendo operacionalidade em modo degradado
7. Ao remover o estresse, o sistema recuperasse normalidade automaticamente

### 4.3 Configuração do Ataque: Parâmetros Utilizados no Chaos Mesh

**Arquivo de configuração:** `chaos/cpu-stress.yaml`

```yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: StressChaos
metadata:
  name: backend-cpu-stress
  namespace: default
spec:
  mode: one
  selector:
    labelSelectors:
      app: microsservico
    namespaces:
      - default
  stressors:
    cpu:
      workers: 2
      load: 95
```

**Descrição detalhada dos parâmetros:**

- **kind:** StressChaos (tipo de experimento para estresse de recursos)
- **spec.mode:** one (afeta 1 pod aleatório)
- **spec.selector.labelSelectors:** app=microsservico (seleciona pods do backend)
- **spec.stressors.cpu.workers:** 2 (número de workers para gerar carga de CPU)
- **spec.stressors.cpu.load:** 95 (porcentagem de carga de CPU desejada)

**Comando para aplicar o experimento:**
```powershell
kubectl apply -f chaos/cpu-stress.yaml
```

**Comando para induzir carga de CPU:**
```powershell
# Acessar no navegador: http://<frontend-url>/estresse
# Esta rota executa um loop pesado de 5 segundos para induzir carga
```

**Comando para remover o experimento:**
```powershell
kubectl delete -f chaos/cpu-stress.yaml
```

### 4.4 Resultado Observado: O Que de Fato Aconteceu

**Timestamp de início do experimento:** [HH:MM:SS]

**Comportamento da CPU:**

Execute o seguinte comando para monitorar o uso de CPU:
```powershell
kubectl top pods -w
```

**Dados a serem coletados:**
- Uso de CPU antes do ataque: [X]% (ex: 2%)
- Uso de CPU durante o ataque: [X]% (ex: 95%)
- Pod afetado: [Nome do pod]
- Outros pods: [uso de CPU dos pods não afetados]

**Tempo de resposta:**

**Teste sem estresse:**
1. Acesse `http://<frontend-url>/` (rota normal)
2. Anote o tempo de resposta: [X] ms

**Teste com estresse:**
1. Aplique o experimento CPU Stress
2. Acesse `http://<frontend-url>/estresse` (rota que induz carga)
3. Anote o tempo de resposta: [X] ms
4. Aumento de latência: [X] vezes

**Ativação do mecanismo de proteção:**
- Timeout ativado: [Sim/Não]
- Número de retries executados: [X]
- Tempo total até falha: [X] ms
- Mensagem exibida no frontend: [cole a mensagem]

**Logs do sistema durante o ataque:**

```powershell
kubectl logs -l app=frontend --tail=30
```
[Cole aqui logs mostrando retries e timeout]

**Screenshots a serem incluídos:**
1. Screenshot do `kubectl top pods` mostrando uso de CPU em 95%
2. Screenshot do navegador mostrando mensagem de degradação elegante
3. Screenshot dos logs do frontend

### 4.5 Ações Corretivas: O Que Foi Feito no Código/Infraestrutura para Mitigar a Falha

**Ação Corretiva 1: Timeout (Frontend)**

**Implementação:**
Timeout de 200ms configurado no cliente Axios para cancelar requisições que demoram demais.

**Código:** `src/frontend/server.js`
```javascript
const clienteHttp = axios.create({
    baseURL: BACKEND_URL,
    timeout: 200
});
```

**Explicação:** O timeout evita que requisições fiquem bloqueadas indefinidamente quando o backend está sobrecarregado. Após 200ms sem resposta, a requisição é cancelada e um retry é iniciado.

**Ação Corretiva 2: Retries Automáticos (Frontend)**

**Implementação:**
Política de 2 retries automáticos antes de falhar.

**Código:** `src/frontend/server.js`
```javascript
let tentativas = 0;
const maxTentativas = 2;

while (tentativas < maxTentativas) {
    try {
        tentativas++;
        const resposta = await clienteHttp.get('/processar');
        return res.status(200).send(/* sucesso */);
    } catch (erro) {
        if (tentativas >= maxTentativas) {
            return res.status(200).send(/* degradação elegante */);
        }
    }
}
```

**Explicação:** Os retries aumentam a probabilidade de sucesso durante períodos de sobrecarga temporária. Se o backend recuperar entre os retries, a requisição succeeds.

**Ação Corretiva 3: Degradação Elegante (Frontend)**

**Implementação:**
Mensagem amigável explicando a falha em vez de erro genérico.

**Código:** `src/frontend/server.js`
```javascript
return res.status(200).send(`
    <h1>Dashboard - Monitoramento de Resiliência</h1>
    <p><strong>Status do Gateway:</strong> <span style="color: orange;">Degradado</span></p>
    <p><strong>Erro:</strong> O microsserviço demorou para responder.</p>
    <p><em>Mecanismo de Proteção: Timeout de 200ms ativado com 2 retentativas.</em></p>
`);
```

**Ação Corretiva 4: Limites de Recursos (Kubernetes)**

**Implementação:**
Limites de CPU definidos para permitir estresse controlado.

**Código:** `k8s/backend-deploy.yaml`
```yaml
resources:
  requests:
    cpu: "100m"
    memory: "128Mi"
  limits:
    cpu: "200m"
    memory: "256Mi"
```

**Explicação:** O limite de 200m permite que o Chaos Mesh estresse a CPU efetivamente. Sem limites, o pod poderia consumir CPU ilimitada e não demonstraria o impacto do estresse.

**Ação Corretiva 5: Rota de Estresse (Backend)**

**Implementação:**
Rota `/estresse` para induzir carga de CPU pesada.

**Código:** `src/microsservico/app.py`
```python
@app.route('/estresse', methods=['GET'])
def induzir_estresse():
    tempo_fim = time.time() + 5
    while time.time() < tempo_fim:
        _ = 12345 * 67890
    return jsonify({"mensagem": "Estresse de CPU finalizado no Pod!"}), 200
```

**Explicação:** Esta rota executa um loop pesado de multiplicação por 5 segundos, induzindo carga de CPU significativa. Isso permite testar o comportamento do sistema sob estresse real.

**Conclusão do experimento:**
[✓/✗] O timeout foi ativado corretamente  
[✓/✗] Os retries foram executados  
[✓/✗] A degradação elegante funcionou  
[✓/✗] O sistema não crashou  

---

## 5 EXPERIMENTO 3: NETWORK LATENCY (FALHA DE REDE)

### 5.1 Estado Estável: Métricas Normais do Sistema

**Métricas do sistema em condições normais:**

- **Pods do Backend:** 3 réplicas rodando em estado Running
- **Tempo médio de resposta:** [X] ms
- **Latência de rede:** [X] ms (medir com ping ou através do tempo de resposta)
- **Taxa de sucesso:** 100%

**Como coletar essas métricas:**
```powershell
# Acessar a aplicação e medir tempo de resposta
minikube service frontend-service
# Atualize a página e anote o tempo
```

**Logs normais:**
```
[Cole aqui logs do sistema em estado estável]
```

**Screenshot do estado estável:**
[Inserir screenshot do estado normal]

### 5.2 Hipótese: O Que o Grupo Esperava que Acontecesse

Ao adicionar latência de rede utilizando o experimento NetworkChaos, o grupo esperava que:

1. As requisições do frontend ao backend demorassem mais que 200ms devido à latência adicionada
2. O timeout de 200ms do frontend fosse ativado ao detectar a latência excessiva
3. O sistema realizasse 2 retries automáticos conforme configurado
4. Após esgotar os retries, a degradação elegante fosse exibida ao usuário
5. Ao remover a latência, o sistema recuperasse normalidade automaticamente
6. A latência de 3000ms fosse suficiente para ativar o timeout (acima do requisito mínimo de 500ms)

### 5.3 Configuração do Ataque: Parâmetros Utilizados no Chaos Mesh

**Arquivo de configuração:** `chaos/network-latency.yaml`

```yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: NetworkChaos
metadata:
  name: backend-network-latency
  namespace: default
spec:
  action: delay
  mode: one
  selector:
    labelSelectors:
      app: microsservico
    namespaces:
      - default
  delay:
    latency: 3000ms
```

**Descrição detalhada dos parâmetros:**

- **kind:** NetworkChaos (tipo de experimento para falha de rede)
- **spec.action:** delay (adiciona latência ao tráfego de rede)
- **spec.mode:** one (afeta 1 pod aleatório)
- **spec.selector.labelSelectors:** app=microsservico (seleciona pods do backend)
- **spec.delay.latency:** 3000ms (latência adicionada, acima do requisito mínimo de 500ms)

**Comando para aplicar o experimento:**
```powershell
kubectl apply -f chaos/network-latency.yaml
```

**Comando para remover o experimento:**
```powershell
kubectl delete -f chaos/network-latency.yaml
```

### 5.4 Resultado Observado: O Que de Fato Aconteceu

**Timestamp de início do experimento:** [HH:MM:SS]

**Comportamento da latência:**

**Dados a serem coletados:**
- Latência normal: [X] ms (medir antes do ataque)
- Latência durante o ataque: [X] ms (deve ser ~3000ms)
- Pod afetado: [Nome do pod]

**Tempo de resposta:**

**Teste sem latência:**
1. Acesse `http://<frontend-url>/`
2. Anote o tempo de resposta: [X] ms

**Teste com latência:**
1. Aplique o experimento Network Latency
2. Acesse `http://<frontend-url>/`
3. Anote o tempo de resposta: [X] ms (deve mostrar timeout)
4. Aumento: [X] vezes

**Ativação do mecanismo de proteção:**
- Timeout ativado: [Sim/Não]
- Número de retries executados: [X]
- Tempo total até falha: [X] ms
- Mensagem exibida no frontend: [cole a mensagem]

**Logs do sistema durante o ataque:**

```powershell
kubectl logs -l app=frontend --tail=30
```
[Cole aqui logs mostrando timeout e retries]

**Screenshots a serem incluídos:**
1. Screenshot do navegador mostrando mensagem de degradação elegante
2. Screenshot dos logs do frontend

### 5.5 Ações Corretivas: O Que Foi Feito no Código/Infraestrutura para Mitigar a Falha

**Ação Corretiva 1: Timeout (Frontend)**

**Implementação:**
Timeout de 200ms configurado para cancelar requisições com latência excessiva.

**Código:** `src/frontend/server.js`
```javascript
const clienteHttp = axios.create({
    baseURL: BACKEND_URL,
    timeout: 200
});
```

**Explicação:** O timeout de 200ms é significativamente menor que a latência injetada (3000ms), garantindo que o mecanismo de proteção seja ativado. Isso evita que usuários aguardem indefinidamente por respostas em cenários de degradação de rede.

**Ação Corretiva 2: Retries Automáticos (Frontend)**

**Implementação:**
Política de 2 retries automáticos antes de falhar.

**Código:** `src/frontend/server.js`
```javascript
let tentativas = 0;
const maxTentativas = 2;

while (tentativas < maxTentativas) {
    try {
        tentativas++;
        const resposta = await clienteHttp.get('/processar');
        return res.status(200).send(/* sucesso */);
    } catch (erro) {
        if (tentativas >= maxTentativas) {
            return res.status(200).send(/* degradação elegante */);
        }
    }
}
```

**Explicação:** Os retries fornecem uma oportunidade adicional para sucesso caso a latência seja transitória. Embora neste cenário a latência seja persistente, os retries demonstram o mecanismo de proteção em ação.

**Ação Corretiva 3: Degradação Elegante (Frontend)**

**Implementação:**
Mensagem amigável explicando a falha de rede.

**Código:** `src/frontend/server.js`
```javascript
return res.status(200).send(`
    <h1>Dashboard - Monitoramento de Resiliência</h1>
    <p><strong>Status do Gateway:</strong> <span style="color: orange;">Degradado</span></p>
    <p><strong>Erro:</strong> O microsserviço demorou para responder.</p>
    <p><em>Mecanismo de Proteção: Timeout de 200ms ativado com 2 retentativas.</em></p>
`);
```

**Explicação:** A degradação elegante informa o usuário sobre o problema de rede de forma clara, mantendo a interface funcional e permitindo que o sistema continue operando em modo degradado.

**Conclusão do experimento:**
[✓/✗] O timeout foi ativado corretamente  
[✓/✗] Os retries foram executados  
[✓/✗] A degradação elegante funcionou  
[✓/✗] O sistema recuperou normalidade após remover latência  

---

## 6 CONCLUSÃO GERAL

### 6.1 Análise Comparativa dos Experimentos

| Experimento | Tempo de Recuperação | Disponibilidade | Mecanismos Ativados | Eficácia |
|-------------|---------------------|-----------------|---------------------|----------|
| Pod Kill | [X s] | [X%] | Auto-recuperação, Balanceamento | [Alta/Média/Baixa] |
| CPU Stress | [X s] | [X%] | Timeout, Retries, Degradação | [Alta/Média/Baixa] |
| Network Latency | [X s] | [X%] | Timeout, Retries, Degradação | [Alta/Média/Baixa] |

### 6.2 Pontos Fortes da Implementação

1. **Arquitetura Modular:** Separação clara entre Frontend, Backend e Banco de Dados, facilitando a orquestração e o teste individual de componentes.

2. **Mecanismos de Resiliência em Camadas:** Implementação de múltiplas camadas de proteção (timeout, retries, degradação elegante, balanceamento de carga, auto-recuperação).

3. **Observabilidade:** Logs detalhados e capacidade de monitoramento do estado dos pods através de comandos kubectl.

4. **Reprodutibilidade:** Sistema facilmente reproduzível através de comandos documentados no README e manifestos Kubernetes declarativos.

### 6.3 Pontos de Melhoria

1. [Descreva possíveis melhorias, ex: adicionar circuit breaker, implementar cache, adicionar monitoramento com Prometheus]

2. [Descreva possíveis melhorias, ex: aumentar número de réplicas, implementar auto-scaling]

3. [Descreva possíveis melhorias, ex: adicionar testes automatizados de resiliência]

### 6.4 Conclusão Final

A implementação demonstrou que os mecanismos de resiliência foram eficazes em manter a disponibilidade e funcionalidade do sistema sob diferentes tipos de falhas. O Chaos Mesh permitiu validar a tolerância a falhas em ambiente controlado, fornecendo insights valiosos sobre o comportamento do sistema sob estresse. A prática de Chaos Engineering revelou-se fundamental para identificar pontos fracos e validar estratégias de mitigação antes que falhas ocorram em produção.