import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import swaggerJsDoc from 'swagger-jsdoc';

import { config } from './config';
import { connectDB } from './config/database';
import { initializeSocket } from './services/socket.service';
import { initializeMQTT } from './services/mqtt.service';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';

const app = express();
const server = http.createServer(app);

// Connect to MongoDB
connectDB();

// Initialize real-time services
initializeSocket(server);
initializeMQTT();

// Middleware
app.use(helmet());
app.use(cors({ origin: config.corsOrigin, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use('/api', limiter);

// Swagger setup
if (config.swaggerEnabled) {
  const swaggerOptions = {
    definition: {
      openapi: '3.0.0',
      info: {
        title: 'Rural Maternal Health Monitoring System API',
        version: '1.0.0',
        description: 'API documentation for the RMHMS backend',
      },
      servers: [{ url: `http://localhost:${config.port}/api` }],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      security: [{ bearerAuth: [] }],
    },
    apis: ['./src/routes/*.ts'],
  };

  const swaggerDocs = swaggerJsDoc(swaggerOptions);
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));
}

// Routes
app.use('/api', routes);

// Error handler
app.use(errorHandler);

// Start server
server.listen(config.port, () => {
  console.log(`🚀 Server running in ${config.nodeEnv} mode on port ${config.port}`);
  if (config.swaggerEnabled) {
    console.log(`📚 Swagger documentation available at http://localhost:${config.port}/api-docs`);
  }
});
