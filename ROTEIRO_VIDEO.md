# Roteiro de Demonstração Prática (10 minutos)
## Trabalho Prático: Sistemas Distribuídos & Engenharia do Caos

**Tempo total:** 10 minutos  
**Objetivo:** Demonstrar injeção de falhas ao vivo e a reação do sistema

---

## Parte 1: Introdução e Estado Normal (2 minutos)

### Cena 1: Apresentação (30 segundos)
- **Narrador:** "Nesta demonstração, apresentaremos um sistema de microsserviços resiliente implementado com Docker, Kubernetes e Chaos Mesh. Vamos demonstrar como o sistema reage a diferentes tipos de falhas injetadas."
- **Visual:** Mostrar o README.md aberto com a arquitetura

### Cena 2: Verificação do Estado Normal (30 segundos)
- **Narrador:** "Primeiro, verificamos que o sistema está operando normalmente com 3 réplicas do backend, 1 do frontend e 1 do PostgreSQL."
- **Ação:** Executar `kubectl get pods`
- **Visual:** Terminal mostrando todos os pods em estado Running

### Cena 3: Teste de Balanceamento de Carga (1 minuto)
- **Narrador:** "Atualizamos a página várias vezes para observar o balanceamento de carga entre as 3 réplicas do backend."
- **Ação:** Atualizar a página (F5) 5-6 vezes
- **Visual:** Navegador mostrando diferentes pods respondendo
- **Narrador:** "Podemos ver que o Kubernetes distribui as requisições automaticamente entre as réplicas backend-deployment-6l9t2, backend-deployment-dzmc9 e backend-deployment-mnbrn."

---

## Parte 2: Experimento 1 - Pod Kill (3 minutos)

### Cena 4: Introdução do Pod Kill (30 segundos)
- **Narrador:** "O primeiro experimento simula a falha de um pod do backend usando o Chaos Mesh. Vamos deletar um pod aleatório e observar a auto-recuperação do Kubernetes."
- **Visual:** Mostrar o arquivo `chaos/pod-kill.yaml` aberto

### Cena 5: Aplicação do Pod Kill (30 segundos)
- **Narrador:** "Aplicamos o experimento Pod Kill."
- **Ação:** Executar `kubectl apply -f chaos/pod-kill.yaml`
- **Visual:** Terminal mostrando `podchaos.chaos-mesh.org/backend-pod-kill created`

### Cena 6: Observação da Falha em Tempo Real (1 minuto)
- **Narrador:** "Observamos o comportamento dos pods em tempo real. O pod backend-deployment-6l9t2 está sendo deletado."
- **Ação:** Executar `kubectl get pods -w`
- **Visual:** Terminal mostrando o pod mudando para "Terminating" e um novo pod sendo criado
- **Narrador:** "O Kubernetes detectou a falha e automaticamente está recriando o pod para manter as 3 réplicas."

### Cena 7: Teste de Disponibilidade Durante a Falha (1 minuto)
- **Narrador:** "Durante a recuperação, testamos a disponibilidade do sistema acessando a aplicação."
- **Ação:** Atualizar a página do navegador 2-3 vezes
- **Visual:** Navegador mostrando que o sistema continua respondendo
- **Narrador:** "O sistema continua disponível porque as requisições são redirecionadas para os pods restantes. O balanceamento de carga garante alta disponibilidade."

### Cena 8: Parada do Experimento (30 segundos)
- **Narrador:** "Removemos o experimento."
- **Ação:** Executar `kubectl delete -f chaos/pod-kill.yaml`
- **Visual:** Terminal mostrando a remoção
- **Narrador:** "O sistema retornou ao estado normal com 3 réplicas rodando."

---

## Parte 3: Experimento 2 - CPU Stress (3 minutos)

### Cena 9: Introdução do CPU Stress (30 segundos)
- **Narrador:** "O segundo experimento simula uma sobrecarga de CPU no microsserviço. Vamos limitar o processamento e induzir carga para observar o mecanismo de timeout."
- **Visual:** Mostrar o arquivo `chaos/cpu-stress.yaml` aberto

### Cena 10: Aplicação do CPU Stress (30 segundos)
- **Narrador:** "Aplicamos o experimento CPU Stress que limitará o processamento do pod a 95% de carga."
- **Ação:** Executar `kubectl apply -f chaos/cpu-stress.yaml`
- **Visual:** Terminal mostrando `stresschaos.chaos-mesh.org/backend-cpu-stress created`

### Cena 11: Indução de Carga e Ativação do Timeout (1 minuto)
- **Narrador:** "Para observar o efeito, acessamos a rota de estresse que induz carga de CPU pesada."
- **Ação:** Acessar `http://<frontend-url>/estresse` no navegador
- **Visual:** Navegador mostrando mensagem de degradação elegante
- **Narrador:** "O frontend detectou que o microsserviço demorou mais de 200ms para responder e ativou o mecanismo de timeout. O sistema realizou 2 tentativas automáticas antes de exibir a mensagem de degradação elegante."

### Cena 12: Verificação dos Logs (30 segundos)
- **Narrador:** "Verificamos os logs para confirmar o comportamento."
- **Ação:** Executar `kubectl logs -l app=frontend --tail=10`
- **Visual:** Terminal mostrando logs de timeout e retries
- **Narrador:** "Os logs mostram que o timeout de 200ms foi ativado e os 2 retries foram executados antes de reportar falha."

### Cena 13: Parada do Experimento e Recuperação (30 segundos)
- **Narrador:** "Removemos o experimento e verificamos a recuperação."
- **Ação:** Executar `kubectl delete -f chaos/cpu-stress.yaml` e atualizar a página normal
- **Visual:** Terminal mostrando a remoção e navegador respondendo normalmente
- **Narrador:** "O sistema recuperou a normalidade imediatamente após remover o estresse de CPU."

---

## Parte 4: Experimento 3 - Network Latency (2 minutos)

### Cena 14: Introdução da Network Latency (30 segundos)
- **Narrador:** "O último experimento simula uma degradação de rede adicionando latência de 3000ms. Vamos observar o efeito no timeout do frontend."
- **Visual:** Mostrar o arquivo `chaos/network-latency.yaml` aberto

### Cena 15: Aplicação da Latência (30 segundos)
- **Narrador:** "Aplicamos o experimento Network Latency."
- **Ação:** Executar `kubectl apply -f chaos/network-latency.yaml`
- **Visual:** Terminal mostrando `networkchaos.chaos-mesh.org/backend-network-latency created`

### Cena 16: Teste de Conectividade e Timeout (1 minuto)
- **Narrador:** "Tentamos acessar a aplicação para observar o efeito da latência."
- **Ação:** Atualizar a página do navegador
- **Visual:** Navegador mostrando mensagem de degradação elegante
- **Narrador:** "Com a latência de 3000ms, o timeout de 200ms do frontend foi ativado. O sistema realizou 2 retries automáticos antes de exibir a mensagem de degradação elegante."

### Cena 17: Parada do Experimento (30 segundos)
- **Narrador:** "Removemos o experimento."
- **Ação:** Executar `kubectl delete -f chaos/network-latency.yaml` e atualizar a página
- **Visual:** Terminal mostrando a remoção e navegador respondendo normalmente
- **Narrador:** "O sistema retornou ao normal após remover a latência."

---

## Parte 5: Conclusão (30 segundos)

### Cena 18: Resumo dos Mecanismos (30 segundos)
- **Narrador:** "Demonstramos que o sistema implementa mecanismos de resiliência eficazes: auto-recuperação de pods, timeout de 200ms, 2 retries automáticos, degradação elegante e balanceamento de carga. O Chaos Mesh permitiu validar a tolerância a falhas em ambiente controlado."
- **Visual:** Mostrar o README.md com a arquitetura novamente

---

## Dicas para a Gravação

### Preparação Antes da Gravação
1. **Tenha tudo pronto:**
   - Minikube rodando
   - Sistema implantado (`kubectl apply -f k8s/`)
   - Chaos Mesh instalado
   - Todos os pods em estado Running

2. **Organize as janelas:**
   - Terminal à esquerda (fonte grande, cores de alto contraste)
   - Navegador à direita (zoom 100-110%)
   - Editor de código em segundo plano (se necessário)

3. **Teste os comandos antes:**
   - Execute todos os comandos uma vez para garantir que funcionam
   - Anote os nomes dos pods que serão afetados
   - Verifique as URLs de acesso

