import { Worker } from "bullmq";
import sharp from "sharp";
import path from "path";
import { ImageJobData } from "../queues/imageQueue";
import { uploadToMinio } from "../config/minioStorage";

const redisConnection = {
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT) || 16543,
  password: process.env.REDIS_PASSWORD,
};


export const jobStatuses = new Map<string, any>();

export const imageWorker = new Worker(
  "image-processing",
  async (job) => {
    const { jobId, originalPath, filename } = job.data as ImageJobData;

    console.log(`Processing job ${jobId} for file ${filename}`);

    jobStatuses.set(jobId, {
      status: "processing",
      progress: 0,
    });

    try {
      const baseName = path.parse(filename).name;
      const processedDir = path.join(process.cwd(), "uploads", "processed");

      const resizedPath = path.join(processedDir, `${baseName}_resized.jpg`);
      await sharp(originalPath)
        .resize(800, 600, { fit: "inside" })
        .toFile(resizedPath);

   
      const resizedUrl = await uploadToMinio(
        resizedPath,
        `processed/${baseName}_resized.jpg`,
        "image/jpeg"
      );

      jobStatuses.set(jobId, {
        status: "processing",
        progress: 33,
      });

      
      const compressedPath = path.join(
        processedDir,
        `${baseName}_compressed.jpg`
      );
      await sharp(originalPath).jpeg({ quality: 70 }).toFile(compressedPath);

      
      const compressedUrl = await uploadToMinio(
        compressedPath,
        `processed/${baseName}_compressed.jpg`,
        "image/jpeg"
      );

      jobStatuses.set(jobId, {
        status: "processing",
        progress: 66,
      });

      
      const thumbnailPath = path.join(
        processedDir,
        `${baseName}_thumbnail.jpg`
      );
      await sharp(originalPath)
        .resize(150, 150, { fit: "cover" })
        .toFile(thumbnailPath);

      
      const thumbnailUrl = await uploadToMinio(
        thumbnailPath,
        `processed/${baseName}_thumbnail.jpg`,
        "image/jpeg"
      );

      
      const originalUrl = await uploadToMinio(
        originalPath,
        `original/${filename}`
      );

    
      const result = {
        status: "completed",
        progress: 100,
        files: {
          original: originalUrl,
          resized: resizedUrl,
          compressed: compressedUrl,
          thumbnail: thumbnailUrl,
        },
      };

      jobStatuses.set(jobId, result);

      console.log(`Job ${jobId} completed successfully`);
      return result;
    } catch (error) {
      console.error(`Job ${jobId} failed:`, error);

      jobStatuses.set(jobId, {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });

      throw error;
    }
  },
  {
    connection: redisConnection,
  }
);

imageWorker.on("completed", (job) => {
  console.log(`Job ${job.id} has been completed`);
});

imageWorker.on("failed", (job, err) => {
  console.log(`Job ${job?.id} has failed with error ${err.message}`);
});
