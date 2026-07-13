# Trabalho Prático: Sistemas Distribuídos & Engenharia do Caos

Arquitetura de microsserviços resiliente com Docker, Kubernetes (Minikube) e Chaos Mesh para injeção de falhas.

## Arquitetura

- **Frontend/Gateway (Node.js):** Timeout de 200ms + 2 retries (Axios) + degradação elegante
- **Backend (Python Flask):** 3 réplicas para alta disponibilidade
- **PostgreSQL:** Camada de persistência

## Pré-requisitos

- Docker Desktop (Linux containers)
- Minikube (v1.38+)
- kubectl
- Helm

## Execução

### 1. Iniciar Cluster

**Rodando pela primeira vez:**
Se encontrar erro `Error writing keys to file(s): Unable to write file`, execute como Administrador ou verifique permissões da pasta `.minikube` em seu perfil de usuário.

**Se ocorrer erro `K8S_APISERVER_MISSING`:**
```powershell
minikube delete
minikube start --driver=docker
```

**Início normal:**
```powershell
minikube start --driver=docker
```

### 1.5 Habilitar Metrics Server
```powershell
minikube addons enable metrics-server
kubectl get pods -n kube-system  # Aguarde metrics-server ficar Running
```

### 2. Instalar Chaos Mesh
```powershell
helm repo add chaos-mesh https://charts.chaos-mesh.org
helm repo update
kubectl create ns chaos-mesh
helm install chaos-mesh chaos-mesh/chaos-mesh -n chaos-mesh --set chaosDaemon.runtime=containerd --set chaosDaemon.socketPath=/run/containerd/containerd.sock
```

### 3. Build e Carregar Imagens
```powershell
cd src/microsservico
docker build -t microsservico-sd .
minikube image load microsservico-sd
cd ../frontend
docker build -t frontend-sd .
minikube image load frontend-sd
cd ../..
```

### 4. Implantar no Kubernetes
```powershell
kubectl apply -f k8s/
kubectl get pods  # Aguarde todos ficarem Running (1/1)
```

### 5. Acessar Aplicação
```powershell
minikube service frontend-service
```

## Observabilidade

```powershell
kubectl logs -l app=microsservico --tail=50 -f
kubectl logs -l app=frontend --tail=50 -f
kubectl get pods -w
```

## Monitoramento de Experimentos de Caos

### Monitorar uso de CPU em tempo real
```powershell
kubectl top pods
# Para atualização automática:
while ($true) { kubectl top pods; Start-Sleep 2; Clear-Host }
```

### Verificar status dos experimentos
```powershell
# Pod Kill
kubectl get podchaos
kubectl describe podchaos backend-pod-kill

# CPU Stress
kubectl get stresschaos
kubectl describe stresschaos backend-cpu-stress

# Network Latency
kubectl get networkchaos
kubectl describe networkchaos backend-network-latency
```

### Coletar logs de timeout e retries (Frontend)
```powershell
kubectl logs -l app=frontend --tail=20
# Procure por mensagens como:
# "[Tentativa 1 falhou] Erro de comunicação com o backend: timeout of 200ms exceeded"
```

### Observar recriação de pods (Pod Kill)
```powershell
kubectl get pods -w
# Observe pods mudando de Running -> Terminating -> Running
```

## Experimentos Chaos Mesh

### 1. Pod Kill (Falha de Instância)
```powershell
kubectl apply -f chaos/pod-kill.yaml
kubectl get pods -w  # Observe recriação automática
kubectl delete -f chaos/pod-kill.yaml  # Parar experimento
```

### 2. CPU Stress (Sobrecarga de Recurso)
```powershell
kubectl apply -f chaos/cpu-stress.yaml
kubectl delete -f chaos/cpu-stress.yaml
```

### 3. Network Latency (Falha de Rede)
```powershell
kubectl apply -f chaos/network-latency.yaml
kubectl delete -f chaos/network-latency.yaml
```

## Limpeza

```powershell
kubectl delete -f k8s/
kubectl delete -f chaos/
helm uninstall chaos-mesh -n chaos-mesh
minikube delete
```