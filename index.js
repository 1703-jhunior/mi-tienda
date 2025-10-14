// index.js
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const app = express();
const PORT = 3000;

// ======= Middlewares =======
app.use(cors({
  origin: 'http://45.232.149.146',
}));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Middleware para permitir solo la IP 45.232.149.146
app.use((req, res, next) => {
  const allowedIp = '45.232.149.146';
  let clientIp = req.headers['x-forwarded-for'] || req.connection.remoteAddress || '';
  // Si hay múltiples IPs (por proxy), toma la primera
  if (clientIp.includes(',')) {
    clientIp = clientIp.split(',')[0].trim();
  }
  // Elimina prefijos IPv6 si existen
  if (clientIp.startsWith('::ffff:')) {
    clientIp = clientIp.replace('::ffff:', '');
  }
  if (clientIp !== allowedIp) {
    return res.status(403).json({ error: 'Acceso denegado: IP no autorizada.' });
  }
  next();
});

// ======= Configuración de Swagger =======
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de Tienda',
      version: '1.0.0',
      description: 'Documentación de la API para la tienda con categorías, productos, imágenes y autenticación',
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Servidor local',
      },
    ],
  },
  apis: ['./routes/*.js'], // 👈 Aquí Swagger busca las anotaciones
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// ======= Rutas API =======
const categoriasRoutes = require('./routes/categorias');
const productosRoutes = require('./routes/productos');
const imagenesRoutes  = require('./routes/imagenes');
const authRoutes = require('./routes/auth');

app.use('/categorias', categoriasRoutes);
app.use('/productos', productosRoutes);
app.use('/imagenes', imagenesRoutes);
app.use('/auth', authRoutes);

// ======= Ruta raíz =======
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ======= Iniciar servidor =======
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor corriendo en http://0.0.0.0:${PORT}`);
  console.log(`📘 Documentación Swagger en http://0.0.0.0:${PORT}/api-docs`);
});
