import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { openApiDocument } from './openapi';

const router = Router();

router.get('/openapi.json', (_req, res) => {
  res.json(openApiDocument);
});

const swaggerOptions = {
  explorer: true,
  customSiteTitle: 'Ledger Estateably API Docs',
};

router.get('/', swaggerUi.setup(openApiDocument, swaggerOptions));
router.use(swaggerUi.serveFiles(openApiDocument, swaggerOptions));

export default router;
