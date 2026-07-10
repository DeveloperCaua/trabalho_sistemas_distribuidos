# Relatório Técnico de Resiliência
## Trabalho Prático: Sistemas Distribuídos & Engenharia do Caos

**Nome:** [Seu Nome]  
**RA:** [Seu RA]  
**Data:** [Data]

---

## Experimento 1: Pod Kill (Falha de Instância)

### Estado Estável
**Métricas normais do sistema:**
- Pods do backend: 3 réplicas rodando (Running)
- Pods do frontend: 1 réplica rodando (Running)
- Pods do PostgreSQL: 1 réplica rodando (Running)
- Tempo médio de resposta: [X] ms
- Taxa de sucesso: 100%
- Balanceamento de carga: Distribuído entre as 3 réplicas

**Logs normais:**
```
[Cole aqui logs do sistema em estado estável]
```

**Screenshot do estado estável:**
[Inserir screenshot do `kubectl get pods`]

### Hipótese
**O que o grupo esperava que acontecesse:**
Ao deletar um pod do backend, esperávamos que:
1. O Kubernetes detectasse a falha automaticamente
2. O pod deletado fosse marcado como "Terminating"
3. Um novo pod fosse criado para manter as 3 réplicas
4. O sistema continuasse disponível durante a recuperação
5. As requisições fossem redirecionadas para os pods restantes
6. O tempo de recuperação fosse inferior a 30 segundos

### Configuração do Ataque
**Parâmetros utilizados no Chaos Mesh:**

**Arquivo:** `chaos/pod-kill.yaml`
```yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: PodChaos
metadata:
  name: backend-pod-kill
spec:
  action: pod-kill
  mode: one
  selector:
    labelSelectors:
      app: microsservico
```

**Parâmetros:**
- **Action:** pod-kill (deleta o pod)
- **Mode:** one (afeta 1 pod)
- **Selector:** app=microsservico (seleciona pods do backend)
- **Namespace:** default

**Comando de execução:**
```powershell
kubectl apply -f chaos/pod-kill.yaml
```

### Resultado Observado
**O que de fato aconteceu:**

**Timestamp de início:** [HH:MM:SS]

**Comportamento dos pods:**
- Pod deletado: [Nome do pod ex: backend-deployment-55bc5bc456-6l9t2]
- Timestamp da deleção: [HH:MM:SS]
- Novo pod criado: [Nome do pod ex: backend-deployment-55bc5bc456-abc123]
- Timestamp da criação: [HH:MM:SS]
- Tempo de recuperação: [X segundos]

**Estado durante a recuperação:**
```
[Cole aqui output do kubectl get pods -w]
```

**Disponibilidade durante a falha:**
- Requisições totais: [X]
- Requisições com sucesso: [X]
- Requisições com falha: [X]
- Taxa de disponibilidade: [X%]

**Logs do sistema durante o ataque:**
```
[Cole aqui logs do frontend e backend]
```

**Screenshot do comportamento observado:**
[Inserir screenshot mostrando pod sendo deletado e recriado]

**Screenshot da aplicação durante o ataque:**
[Inserir screenshot do navegador mostrando disponibilidade]

### Ações Corretivas
**O que foi feito no código/infraestrutura para mitigar a falha:**

1. **Balanceamento de Carga (Kubernetes):**
   - Configurado 3 réplicas do backend no deployment
   - Service do tipo ClusterIP distribui requisições automaticamente
   - Código: `k8s/backend-deploy.yaml` - `replicas: 3`

2. **Auto-recuperação (Kubernetes):**
   - Deployment Controller monitora estado dos pods
   - Automaticamente recria pods quando detecta falha
   - Mecanismo nativo do Kubernetes, sem código adicional

3. **Timeout e Retries (Frontend):**
   - Timeout de 200ms para evitar requisições pendentes
   - 2 retries automáticos antes de falhar
   - Código: `src/frontend/server.js` - `timeout: 200` e `maxTentativas: 2`

4. **Degradação Elegante (Frontend):**
   - Mensagem amigável em caso de falha
   - Sistema não crasha, degrada gracefulmente
   - Código: `src/frontend/server.js` - resposta com status "Degradado"

**Conclusão do experimento:**
[✓/✗] O sistema manteve disponibilidade durante a falha de pod  
[✓/✗] O Kubernetes recriou o pod automaticamente  
[✓/✗] O tempo de recuperação foi aceitável  

---

## Experimento 2: CPU Stress (Sobrecarga de Recurso)

### Estado Estável
**Métricas normais do sistema:**
- Pods do backend: 3 réplicas rodando (Running)
- Uso de CPU por pod: [X]%
- Tempo médio de resposta: [X] ms
- Taxa de sucesso: 100%

**Logs normais:**
```
[Cole aqui logs do sistema em estado estável]
```

**Screenshot do estado estável:**
[Inserir screenshot do `kubectl top pods` ou monitoramento]

### Hipótese
**O que o grupo esperava que acontecesse:**
Ao aplicar estresse de CPU, esperávamos que:
1. O uso de CPU dos pods aumentasse significativamente
2. O tempo de resposta das requisições aumentasse
3. O timeout de 200ms do frontend fosse ativado
4. O sistema realizasse 2 retries automáticos
5. Após esgotar os retries, degradação elegante fosse exibida
6. O sistema não crashasse completamente

### Configuração do Ataque
**Parâmetros utilizados no Chaos Mesh:**

**Arquivo:** `chaos/cpu-stress.yaml`
```yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: StressChaos
metadata:
  name: backend-cpu-stress
spec:
  mode: one
  selector:
    labelSelectors:
      app: microsservico
  stressors:
    cpu:
      workers: 2
      load: 95
```

**Parâmetros:**
- **Mode:** one (afeta 1 pod)
- **Selector:** app=microsservico (seleciona pods do backend)
- **CPU Workers:** 2 (número de workers para estressar)
- **CPU Load:** 95% (carga de CPU desejada)

**Comando de execução:**
```powershell
kubectl apply -f chaos/cpu-stress.yaml
```

**Comando para induzir carga:**
```powershell
# Acessar no navegador: http://<frontend-url>/estresse
```

### Resultado Observado
**O que de fato aconteceu:**

**Timestamp de início:** [HH:MM:SS]

**Comportamento da CPU:**
- Uso de CPU antes do ataque: [X]%
- Uso de CPU durante o ataque: [X]%
- Pod afetado: [Nome do pod]

**Tempo de resposta:**
- Normal: [X] ms
- Com estresse: [X] ms
- Aumento: [X] vezes

**Ativação do mecanismo de proteção:**
- Timeout ativado: [Sim/Não]
- Número de retries: [X]
- Tempo total até falha: [X] ms

**Mensagem exibida no frontend:**
```
[Cole aqui a mensagem de degradação elegante]
```

**Logs do sistema durante o ataque:**
```
[Cole aqui logs mostrando retries e timeout]
```

**Screenshot do comportamento observado:**
[Inserir screenshot mostrando mensagem de degradação]

**Screenshot de monitoramento de CPU:**
[Inserir screenshot do uso de CPU]

### Ações Corretivas
**O que foi feito no código/infraestrutura para mitigar a falha:**

1. **Timeout (Frontend):**
   - Timeout de 200ms configurado no Axios
   - Cancela requisições que demoram demais
   - Código: `src/frontend/server.js` - `timeout: 200`

2. **Retries Automáticos (Frontend):**
   - 2 tentativas automáticas antes de falhar
   - Loop while com maxTentativas = 2
   - Código: `src/frontend/server.js` - lógica de retries

3. **Degradação Elegante (Frontend):**
   - Mensagem amigável explicando a falha
   - Sistema continua operacional
   - Código: `src/frontend/server.js` - resposta com status "Degradado"

4. **Limites de Recursos (Kubernetes):**
   - Limites de CPU definidos para permitir estresse
   - Código: `k8s/backend-deploy.yaml` - `limits.cpu: 200m`

5. **Rota de Estresse (Backend):**
   - Rota `/estresse` para induzir carga de CPU
   - Loop pesado de 5 segundos
   - Código: `src/microsservico/app.py` - rota `/estresse`

**Conclusão do experimento:**
[✓/✗] O timeout foi ativado corretamente  
[✓/✗] Os retries foram executados  
[✓/✗] A degradação elegante funcionou  
[✓/✗] O sistema não crashou  

---

## Experimento 3: Network Latency (Falha de Rede)

### Estado Estável
**Métricas normais do sistema:**
- Pods do backend: 3 réplicas rodando (Running)
- Tempo médio de resposta: [X] ms
- Latência de rede: [X] ms
- Taxa de sucesso: 100%

**Logs normais:**
```
[Cole aqui logs do sistema em estado estável]
```

**Screenshot do estado estável:**
[Inserir screenshot do estado normal]

### Hipótese
**O que o grupo esperava que acontecesse:**
Ao adicionar latência de rede, esperávamos que:
1. As requisições demorassem mais que 200ms
2. O timeout do frontend fosse ativado
3. O sistema realizasse 2 retries automáticos
4. Após esgotar os retries, degradação elegante fosse exibida
5. Ao remover a latência, o sistema recuperasse normalidade

### Configuração do Ataque
**Parâmetros utilizados no Chaos Mesh:**

**Arquivo:** `chaos/network-latency.yaml`
```yaml
apiVersion: chaos-mesh.org/v1alpha1
kind: NetworkChaos
metadata:
  name: backend-network-latency
spec:
  action: delay
  mode: one
  selector:
    labelSelectors:
      app: microsservico
  delay:
    latency: 3000ms
```

**Parâmetros:**
- **Action:** delay (adiciona latência)
- **Mode:** one (afeta 1 pod)
- **Selector:** app=microsservico (seleciona pods do backend)
- **Latency:** 3000ms (latência adicionada)

**Comando de execução:**
```powershell
kubectl apply -f chaos/network-latency.yaml
```

### Resultado Observado
**O que de fato aconteceu:**

**Timestamp de início:** [HH:MM:SS]

**Comportamento da latência:**
- Latência normal: [X] ms
- Latência durante o ataque: [X] ms
- Pod afetado: [Nome do pod]

**Tempo de resposta:**
- Normal: [X] ms
- Com latência: [X] ms (timeout)
- Aumento: [X] vezes

**Ativação do mecanismo de proteção:**
- Timeout ativado: [Sim/Não]
- Número de retries: [X]
- Tempo total até falha: [X] ms

**Mensagem exibida no frontend:**
```
[Cole aqui a mensagem de degradação elegante]
```

**Logs do sistema durante o ataque:**
```
[Cole aqui logs mostrando timeout e retries]
```

**Screenshot do comportamento observado:**
[Inserir screenshot mostrando mensagem de degradação]

### Ações Corretivas
**O que foi feito no código/infraestrutura para mitigar a falha:**

1. **Timeout (Frontend):**
   - Timeout de 200ms configurado no Axios
   - Cancela requisições com latência excessiva
   - Código: `src/frontend/server.js` - `timeout: 200`

2. **Retries Automáticos (Frontend):**
   - 2 tentativas automáticas antes de falhar
   - Loop while com maxTentativas = 2
   - Código: `src/frontend/server.js` - lógica de retries

3. **Degradação Elegante (Frontend):**
   - Mensagem amigável explicando a falha de rede
   - Sistema continua operacional
   - Código: `src/frontend/server.js` - resposta com status "Degradado"

**Conclusão do experimento:**
[✓/✗] O timeout foi ativado corretamente  
[✓/✗] Os retries foram executados  
[✓/✗] A degradação elegante funcionou  
[✓/✗] O sistema recuperou normalidade após remover latência  

---

## Conclusão Geral

### Análise Comparativa dos Experimentos

| Experimento | Tempo de Recuperação | Disponibilidade | Mecanismos Ativados | Eficácia |
|-------------|---------------------|-----------------|---------------------|----------|
| Pod Kill | [X s] | [X%] | Auto-recuperação, Balanceamento | [Alta/Média/Baixa] |
| CPU Stress | [X s] | [X%] | Timeout, Retries, Degradação | [Alta/Média/Baixa] |
| Network Latency | [X s] | [X%] | Timeout, Retries, Degradação | [Alta/Média/Baixa] |

### Pontos Fortes da Implementação

1. [Descreva]
2. [Descreva]
3. [Descreva]

### Pontos de Melhoria

1. [Descreva]
2. [Descreva]
3. [Descreva]

### Conclusão Final

[Escreva um parágrafo concluindo sobre a eficácia dos mecanismos de resiliência implementados e a importância de testar falhas em sistemas distribuídos]