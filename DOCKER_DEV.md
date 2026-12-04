# Docker Compose Development Setup

This directory contains a complete Docker Compose configuration for local development of the Personal Ledger application.

## Overview

The docker-compose setup includes three services:

- **MongoDB** (v7.0) - Database running on port 27017
- **API** - Express.js REST API running on port 3000 with hot-reload support
- **Web** - React + Vite frontend running on port 5173 with hot-reload support

All services communicate through a dedicated Docker network and use volume mounts for live code reloading during development.

## Prerequisites

- Docker and Docker Compose installed (Docker Desktop includes both)
- Port availability: 3000 (API), 5173 (Web), 27017 (MongoDB)

## Getting Started

### 1. Start All Services

```bash
docker-compose up
```

This will:
- Build both API and Web images (or use cached versions)
- Start MongoDB with health checks
- Wait for MongoDB to be ready before starting API
- Start the API with hot-reload capability
- Start the Web dev server with hot-reload capability

### 2. Access the Applications

| Service | URL | Purpose |
|---------|-----|---------|
| Web Dashboard | http://localhost:5173 | Frontend application |
| API Server | http://localhost:3000 | REST API endpoints |
| API Health | http://localhost:3000/health | Service health check |
| MongoDB | localhost:27017 | Database (internal) |

### 3. View Logs

```bash
# View all service logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f api
docker-compose logs -f web
docker-compose logs -f mongodb
```

## Common Commands

### Start Services in Background

```bash
docker-compose up -d
```

### Stop All Services

```bash
docker-compose stop
```

### Stop and Remove Containers

```bash
docker-compose down
```

### Remove All Data (Including MongoDB volumes)

```bash
docker-compose down -v
```

### Rebuild Images (after dependency changes)

```bash
docker-compose build
docker-compose up
```

### Rebuild Specific Service

```bash
docker-compose build api
docker-compose up api
```

### Execute Command in Running Container

```bash
# Run command in API container
docker-compose exec api pnpm test

# Run command in Web container
docker-compose exec web pnpm build

# Access MongoDB shell
docker-compose exec mongodb mongosh
```

## Development Workflow

### Code Changes and Hot Reload

Both the API and Web services support hot-reload:

- **API**: Changes to files in `api/src/` automatically restart the server via `ts-node-dev`
- **Web**: Changes to files in `web/src/` automatically refresh the browser via Vite HMR

### Adding Dependencies

If you need to add new dependencies:

```bash
# For API
docker-compose exec api pnpm add <package-name>

# For Web
docker-compose exec web pnpm add <package-name>
```

Then rebuild to update lock files:

```bash
docker-compose build
docker-compose up
```

### Database Access

Connect to MongoDB from your host machine:

```bash
# Using mongosh CLI
mongosh mongodb://localhost:27017/ledger-estateably

# Or use a MongoDB client UI (Compass, NoSQLBooster, etc.)
# Connection string: mongodb://localhost:27017
```

### Debugging

#### API Debugging

Enable additional logging by setting `LOG_LEVEL`:

```bash
# In docker-compose.yaml, adjust:
# - LOG_LEVEL=debug
docker-compose up
```

#### Web Debugging

Use browser DevTools (F12) to debug React components and inspect network requests.

## Environment Configuration

Environment variables are configured in `docker-compose.yaml` under each service's `environment` section.

### Optional LLM Configuration

To enable AI-powered insights, set these variables in `docker-compose.yaml`:

```yaml
api:
  environment:
    - LLM_API_KEY=sk_your_key_here
    - LLM_PROVIDER=openai  # or 'anthropic'
```

## Networking

Services communicate via a custom Docker bridge network (`ledger-network`):

- **From Web to API**: Use `http://api:3000` for internal requests
- **From API to MongoDB**: Use `mongodb://mongodb:27017` (as configured)
- **From host machine**: Use `http://localhost:3000` and `http://localhost:5173`

## Persistence

MongoDB data is persisted in Docker volumes:

- `mongodb_data` - Database files
- `mongodb_config` - MongoDB configuration

Dependencies (node_modules) are also persisted in separate volumes:

- `api_node_modules` - API dependencies
- `web_node_modules` - Web dependencies

This prevents needing to reinstall dependencies on every container restart.

## Troubleshooting

### Services won't start

```bash
# Check for port conflicts
lsof -i :3000
lsof -i :5173
lsof -i :27017

# Clean up and restart
docker-compose down -v
docker-compose up --build
```

### Database connection errors

```bash
# Verify MongoDB is healthy
docker-compose logs mongodb

# Check if MongoDB is responding
docker-compose exec mongodb mongosh --version
```

### Hot-reload not working

```bash
# Ensure volumes are mounted correctly
docker inspect ledger-api | grep -A 20 Mounts

# If volumes are missing, rebuild
docker-compose down
docker-compose up --build
```

### Out of disk space (after repeated builds)

```bash
# Remove unused Docker resources
docker system prune -a

# Remove specific dangling volumes
docker volume prune
```

## Production Build

For production deployment, use the original `Dockerfile` in each service directory:

```bash
# Build production images
docker build -t ledger-api:latest ./api
docker build -t ledger-web:latest ./web

# Push to registry
docker push ledger-api:latest
docker push ledger-web:latest
```

Refer to `api/deploy/` and `api/deploy/k8s/` for Kubernetes and Terraform configurations.

## Notes

- MongoDB runs with authentication disabled for development convenience. For production, enable authentication.
- The API runs with `NODE_ENV=development`, which may affect performance. Use `Dockerfile` (not `.dev`) for production.
- Web dev server binds to `0.0.0.0` for access from Docker host.
- Ensure Docker daemon has sufficient resources (CPU, memory, disk) for optimal performance.

---

For more information on the application architecture, see [AGENTS.md](./AGENTS.md) and [SETUP.md](./SETUP.md).
