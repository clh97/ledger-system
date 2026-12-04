# Docker Compose Setup Summary

## Overview

A complete Docker Compose configuration has been created to streamline local development of the Personal Ledger application (web + API + MongoDB).

## Files Created

### Core Docker Compose Files

| File | Purpose |
|------|---------|
| **docker-compose.yaml** | Main development configuration with 3 services (MongoDB, API, Web) with hot-reload support |
| **docker-compose.prod.yaml** | Production-ready configuration with security hardening and health checks |
| **.env.docker** | Environment variables template for Docker services |

### Dockerfiles

| File | Purpose |
|------|---------|
| **api/Dockerfile.dev** | Development Dockerfile for API with ts-node-dev hot-reload |
| **api/Dockerfile** | Existing production Dockerfile (pre-built, optimized) |
| **web/Dockerfile.dev** | Development Dockerfile for Web (Vite dev server) |

### Optimization Files

| File | Purpose |
|------|---------|
| **api/.dockerignore** | Excludes unnecessary files from API build context |
| **web/.dockerignore** | Excludes unnecessary files from Web build context |

### Documentation & Scripts

| File | Purpose |
|------|---------|
| **DOCKER_DEV.md** | Comprehensive guide to using the Docker development setup |
| **docker-compose.sh** | Convenience script for common Docker Compose commands |

## Quick Start

### Option 1: Using the helper script (Recommended)

```bash
# Start services with logs
./docker-compose.sh up

# Or start in background
./docker-compose.sh up -d

# View logs
./docker-compose.sh logs

# Stop services
./docker-compose.sh stop

# Full restart
./docker-compose.sh restart

# See all commands
./docker-compose.sh help
```

### Option 2: Direct Docker Compose commands

```bash
# Start all services
docker-compose up

# Start in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose stop

# Clean up everything
docker-compose down -v
```

## Service Details

### MongoDB (Port 27017)
- **Image**: mongo:7.0-alpine
- **Volume**: mongodb_data, mongodb_config
- **Health Check**: Built-in MongoDB ping check
- **Network**: ledger-network

### API (Port 3000)
- **Image**: Built from api/Dockerfile.dev
- **Dev Command**: `pnpm dev` (ts-node-dev with hot-reload)
- **Environment**: NODE_ENV=development, MongoDB connection
- **Hot-Reload**: Changes to `api/src/` automatically restart server
- **Volume Mounts**: Source code for live editing
- **Network**: ledger-network

### Web (Port 5173)
- **Image**: Built from web/Dockerfile.dev
- **Dev Command**: `pnpm dev` with Vite dev server
- **Environment**: VITE_API_URL=http://localhost:3000
- **Hot-Reload**: HMR enabled, changes refresh browser automatically
- **Volume Mounts**: Source code for live editing
- **Network**: ledger-network

## Access Points

| Service | URL | Purpose |
|---------|-----|---------|
| Web Dashboard | http://localhost:5173 | React frontend |
| API Endpoints | http://localhost:3000 | REST API |
| API Health Check | http://localhost:3000/health | Service status |
| MongoDB | localhost:27017 | Database (internal) |

## Development Workflow

### 1. Code Changes with Auto-Reload

```bash
# Terminal 1: Start services
./docker-compose.sh up

# Terminal 2: Edit code (api/src/* or web/src/*)
# Changes automatically reload in containers
```

### 2. Add Dependencies

```bash
# Add to API
docker-compose exec api pnpm add <package>

# Add to Web
docker-compose exec web pnpm add <package>

# Rebuild to update lock files
docker-compose build
```

### 3. Run Tests

```bash
docker-compose exec api pnpm test
docker-compose exec web pnpm build
```

### 4. Database Access

```bash
# Access MongoDB shell
docker-compose exec mongodb mongosh

# Or use MongoDB client GUI (Compass, NoSQLBooster)
# Connection: mongodb://localhost:27017
```

### 5. View Service Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f web
docker-compose logs -f mongodb
```

## Key Features

✅ **Hot-Reload Development**: Code changes automatically rebuild/refresh  
✅ **Network Isolation**: Services communicate via Docker network  
✅ **Volume Persistence**: MongoDB data persists across restarts  
✅ **Health Checks**: Services verify dependency readiness  
✅ **Easy Dependencies**: pnpm workspace configuration maintained  
✅ **Production Ready**: Separate docker-compose.prod.yaml available  
✅ **Environment Configuration**: .env.docker for easy customization  

## Troubleshooting

### Services won't start
```bash
# Check port conflicts
lsof -i :3000
lsof -i :5173
lsof -i :27017

# Clean rebuild
docker-compose down -v
docker-compose up --build
```

### Hot-reload not working
```bash
# Verify volume mounts
docker inspect ledger-api | grep -A 20 Mounts

# Rebuild if needed
docker-compose build api
```

### Database connection errors
```bash
# Check MongoDB logs
docker-compose logs mongodb

# Verify health
docker-compose exec mongodb mongosh --version
```

## Production Deployment

For production scenarios:

```bash
# Build production images
docker build -t ledger-api:latest ./api
docker build -t ledger-web:latest ./web

# Use docker-compose.prod.yaml
docker-compose -f docker-compose.prod.yaml up
```

The production configuration includes:
- Security hardening (no-new-privileges)
- Proper health checks
- Authentication for MongoDB
- Optional Nginx reverse proxy
- Production-optimized images

## Next Steps

1. **Review DOCKER_DEV.md** for comprehensive documentation
2. **Start Development**: `./docker-compose.sh up`
3. **Access Dashboard**: http://localhost:5173
4. **Begin Coding**: Changes auto-reload in containers
5. **Monitor Logs**: `./docker-compose.sh logs`

## Support

For detailed information and advanced usage, see:
- **DOCKER_DEV.md** - Complete Docker development guide
- **AGENTS.md** - Application architecture
- **SETUP.md** - Project setup documentation

---

**Setup completed!** Your local development environment is ready to go. 🚀
