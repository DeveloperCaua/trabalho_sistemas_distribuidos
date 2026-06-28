# 🚀 Trabalho Prático: Sistemas Distribuídos & Engenharia do Caos

Este repositório contém a implementação de uma arquitetura de microsserviços resiliente, conteinerizada e orquestrada utilizando **Docker**, **Kubernetes (Minikube)** e **Chaos Mesh** para experimentos de injeção de falhas.

---

## 🏗️ Arquitetura do Sistema

A aplicação foi projetada seguindo os princípios de tolerância a falhas, alta disponibilidade e degradação elegante, sendo dividida em três componentes principais:

1. **Frontend / API Gateway (Node.js & Express):** Atua como ponto de entrada do usuário. Implementa mecanismos de proteção como **Timeout de 200ms** e política de **Retries (2 tentativas)** utilizando Axios para mitigar indisponibilidades temporárias do backend.
2. **Microsserviço de Negócio (Python & Flask):** Responsável pelo processamento lógico. Roda com **3 réplicas simultâneas** controladas pelo Kubernetes para garantir alta disponibilidade durante ataques de destruição de Pods.
3. **Banco de Dados (PostgreSQL):** Camada de persistência isolada utilizada pelo microsserviço para registro e leitura de transações.

---

## 🛠️ Pré-requisitos para Execução

Antes de iniciar, certifique-se de possuir instalado no ambiente host (Windows 11):
* **Docker Desktop** (com suporte a containers Linux ativado)
* **Minikube** (v1.38+)
* **Kubectl** (CLI de controle do Kubernetes)
* **Helm** (Gerenciador de pacotes para a instalação do Chaos Mesh)

---

## 🚀 Guia de Execução Passo a Passo

Execute os comandos abaixo utilizando o **PowerShell** em modo Administrador, a partir do diretório raiz do projeto.

### Passo 1: Inicializar o Cluster Kubernetes Local
Inicie o Minikube utilizando o Docker como driver padrão de infraestrutura:
```powershell
minikube start --driver=docker
```

### Passo 2: Inicializar o Cluster Kubernetes Local
# 1. Build e carga do Microsserviço (Backend)
```powershell
cd src/backend
docker build -t microsservico-sd .
minikube image load microsservico-sd
cd ../..
```

# 2. Build e carga do Frontend (Gateway com Timeout/Retry)
```powershell
cd src/frontend
docker build -t frontend-sd:v3 .
minikube image load frontend-sd:v3
cd ../..
```

# Passo 3: Implantar os Manifestos no Kubernetes
O Kubernetes lerá os manifestos declarativos da pasta k8s/ para provisionar os Deployments, Services e variáveis de ambiente de forma integrada:
```powershell
kubectl apply -f k8s/
```

# Passo 4: Verificar a Saúde da Aplicação
Aguarde alguns segundos até que todos os componentes estabilizem no estado Running com a marcação 1/1 na coluna READY.
```powershell
kubectl apply -f k8s/
```
Esperado: 3 Pods de backend, 1 Pod do postgres e 1 Pod de frontend ativos.

# Passo 5: Acessar a Aplicação pelo Navegador
Como o cluster roda em ambiente isolado, utilize o utilitário do Minikube para expor o serviço do Frontend e abrir automaticamente o Dashboard no navegador padrão do Windows:
```powershell
minikube service frontend-service
```
💡 Dica de Avaliação: Atualize a página do navegador (F5) repetidas vezes para observar o balanceamento de carga nativo do Kubernetes alternando o processamento dinamicamente entre os nomes das 3 réplicas de Pods do backend.

## ⚡ Estrutura de Resiliência Implementada (Código)
# Mecanismo de Timeout e Retry (Frontend)
Caso o microsserviço de negócio sofra degradação ou lentidão severa (ex: ataques de rede ou estresse de CPU), o frontend cancela a requisição após 200ms e realiza uma nova tentativa imediata antes de reportar falha ao cliente.

Se a falha persistir após os retries, entra em ação a Degradação Elegante, exibindo uma interface amigável alertando sobre a instabilidade, sem derrubar a aplicação principal.

# Definição de Recursos e Réplicas (Manifestos)
O arquivo backend-deploy.yaml define limites estritos de processamento para permitir que ferramentas de caos consigam simular gargalos reais de hardware:
```yaml
resources:
  requests:
    cpu: "100m"
    memory: "128Mi"
  limits:
    cpu: "200m"
    memory: "256Mi"
```

## ⚡ Experimentos de Engenharia do Caos (Chaos Mesh)
Utilizamos o Chaos Mesh para validar a resiliência do sistema através da injeção de falhas controladas.

# Experimento 1: Pod Kill (Resiliência e Auto-recuperação)
Este teste valida se o Kubernetes consegue manter a disponibilidade do sistema mesmo com a interrupção abrupta de uma instância de microsserviço.

Descrição: O Chaos Mesh deleta um pod aleatório do microsserviço. O Kubernetes deve identificar a falha, encerrar o pod e instanciar um novo substituto instantaneamente para manter as 3 réplicas exigidas.

Comando para rodar:
```powershell
kubectl apply -f chaos/pod-kill.yaml
```
Verificação: Utilize:
```powershell
kubectl get pods
```
e observe o tempo de vida (AGE) das novas réplicas sendo criadas.

# Experimento 2: CPU Stress (Sobrecarga de Processamento)
implementar...

# Experimento 3: Network Latency (Degradação de Rede)
implementar...