import express from 'express';
import { userRoutes } from './routes/user.routes';
import { authRoutes} from './routes/auth.routes'
import { materialRoutes } from './routes/material.routes';
import { actividadRoutes } from './routes/actividad.routes';
import { materiaRoutes } from './routes/materia.route'
import { handleError } from './middlewares/error.middleware';
import { logRequest } from './middlewares/logger.middleware';
import comisionRoutes from './routes/comision.routes';

require('dotenv').config()

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(logRequest);

const cors = require('cors');
var corsOptions = {
  origin: process.env.FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}

app.use(cors(corsOptions));

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/materials', materialRoutes);
app.use('/actividades', actividadRoutes);
app.use('/materias', materiaRoutes);
app.use('/comisiones', comisionRoutes);


app.use(handleError);
app.listen(PORT, () => {
 console.log(` Server running on port ${PORT}`);
});
