
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs/promises';


export const s3Client = new S3Client({
  endpoint: 'http://localhost:9000',
  region: 'us-east-1', 
  credentials: {
    accessKeyId: 'minioadmin',
    secretAccessKey: 'minioadmin',
  },
  forcePathStyle: true, 
});

export const BUCKET_NAME = 'image-uploads';

// Upload file to Minio
export async function uploadToMinio(
  filePath: string,
  key: string,
  contentType: string = 'image/jpeg'
): Promise<string> {
  try {
    const fileContent = await fs.readFile(filePath);

    await s3Client.send(
      new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: fileContent,
        ContentType: contentType,
      })
    );

    return `http://localhost:9000/${BUCKET_NAME}/${key}`;
  } catch (error) {
    console.error('Error uploading to Minio:', error);
    throw error;
  }
}