# CloudApp — Node.js on Kubernetes (AWS Free Tier)

## Project Structure
```
nodejs-k8s-app/
├── server.js             # Node.js application
├── package.json          # Node metadata
├── Dockerfile            # Container image instructions
├── k8s-deployment.yaml   # Kubernetes Deployment
├── k8s-service.yaml      # Kubernetes Service (NodePort)
└── .dockerignore
```

---

## Phase 1: Run Locally (Test)
```bash
node server.js
# Open: http://localhost:3000
```

---

## Phase 2: Build & Test Docker Image
```bash
docker build -t cloudapp:latest .
docker run -p 3000:3000 cloudapp:latest
# Open: http://localhost:3000
```

---

## Phase 3: Push to Amazon ECR
```bash
# 1. Create ECR repo (AWS Console or CLI)
aws ecr create-repository --repository-name cloudapp --region us-east-1

# 2. Authenticate Docker to ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com

# 3. Tag image
docker tag cloudapp:latest \
  <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/cloudapp:latest

# 4. Push image
docker push <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com/cloudapp:latest
```

---

## Phase 4: Launch EC2 (Free Tier)
- AMI: Ubuntu 22.04
- Type: t2.micro
- Security Group: Open ports 22 (SSH) and 30080 (NodePort)

---

## Phase 5: Setup EC2 — Install Docker & Minikube
```bash
# SSH into EC2
ssh -i your-key.pem ubuntu@<EC2-PUBLIC-IP>

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
sudo apt install -y docker.io
sudo usermod -aG docker ubuntu
newgrp docker

# Install kubectl
curl -LO https://dl.k8s.io/release/$(curl -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl
chmod +x kubectl && sudo mv kubectl /usr/local/bin/

# Install Minikube
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube

# Start Minikube (use none driver on EC2)
sudo minikube start --driver=none
sudo chown -R ubuntu /home/ubuntu/.minikube
sudo chown -R ubuntu /home/ubuntu/.kube
```

---

## Phase 6: Authenticate EC2 to ECR
```bash
# Install AWS CLI
sudo apt install -y awscli

# Configure (use IAM role on EC2, or set keys)
aws configure

# Login to ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  <YOUR_ACCOUNT_ID>.dkr.ecr.us-east-1.amazonaws.com
```

---

## Phase 7: Deploy to Kubernetes
```bash
# Update image URL in k8s-deployment.yaml first, then:

kubectl apply -f k8s-deployment.yaml
kubectl apply -f k8s-service.yaml

# Verify
kubectl get pods
kubectl get services
```

---

## Phase 8: Access the App
```
http://<EC2-PUBLIC-IP>:30080
http://<EC2-PUBLIC-IP>:30080/health
```

---

## Scaling Demo
```bash
kubectl scale deployment cloudapp-deployment --replicas=2
kubectl get pods
```

---

## Phase 9: Cleanup (IMPORTANT — avoid charges)
```bash
kubectl delete -f k8s-deployment.yaml
kubectl delete -f k8s-service.yaml
minikube stop
# Also terminate EC2 instance from AWS Console
# Delete ECR images from AWS Console
```
