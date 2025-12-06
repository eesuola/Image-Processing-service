
import express from 'express';
import path from 'path';
import uploadRoutes from './routes/upload.routes';
import './workers/imageWorker';
import { configDotenv } from 'dotenv';
configDotenv();

const app = express();
const PORT = process.env.PORT || 3000;


app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Routes
app.use('/api', uploadRoutes);


app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Image processing service is running' });
});

app.listen(PORT, () => {
  console.log(` Server is running on http://localhost:${PORT}`);
  console.log(` Upload endpoint: http://localhost:${PORT}/api/upload`);
});