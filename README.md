<div align="center">
  <img src="screenshot.png" alt="Screenshot of the ledger system" width="720">
</div>

## HOW TO RUN

Create `api/.env` containing:

```ini
PORT=3000 # Mapped to 3001 on docker-compose
CORS_ORIGIN=http://localhost:5173
```

1. On your terminal, run `docker compose up --build` and wait for the three containers to spin up
2. Access front-end on [localhost:5173](http://localhost:5173/)
3. Access back-end on [localhost:3001/docs](http://localhost:3001/docs/)

Alternate between live api mode and demonstration mode on bottom-left toggle button.

## ARCHITECTURE

You can check the partially AI-generated system architecture summary on [ARCHITECTURE.md](./ARCHITECTURE.md)
