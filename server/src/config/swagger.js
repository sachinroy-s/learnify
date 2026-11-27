import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env.js';

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Learnify API',
      version: '1.0.0',
      description: 'REST API documentation for the Learnify Online Learning Marketplace.',
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}/api/v1`,
        description: 'Development server',
      },
    ],
  },
  apis: ['./src/modules/**/*.routes.js', './src/routes/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
