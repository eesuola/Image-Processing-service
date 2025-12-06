// src/queues/imageQueue.ts
import { Queue } from 'bullmq';
import { configDotenv } from 'dotenv';
configDotenv();

const redisConnection = {
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT) || 16543,
  password: process.env.REDIS_PASSWORD 
};
export const imageQueue = new Queue('image-processing', {
  connection: redisConnection,
});

export interface ImageJobData {
  jobId: string;
  originalPath: string;
  filename: string;
}