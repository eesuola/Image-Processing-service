# BullMQ Image Processing API

## Overview

This project is an asynchronous image processing service built with TypeScript, Node.js, and Express. It leverages BullMQ for robust task queuing and Sharp for efficient image manipulation, storing processed files in MinIO (S3-compatible storage).

## Features

- ✨ **Asynchronous Image Processing**: Utilizes BullMQ to process image resizing, compression, and thumbnail generation in the background, ensuring non-blocking API responses.
- 🚀 **Scalable Task Queuing**: Implements BullMQ with Redis for managing image processing jobs, allowing for high throughput and reliable task execution.
- 🖼️ **Image Manipulation**: Employs the Sharp library for high-performance image transformations, including resizing, compressing, and creating thumbnails.
- 💾 **Flexible Storage**: Configurable to use local storage or cloud-compatible object storage like MinIO (or AWS S3) for original and processed images.
- 📊 **Real-time Job Status**: Provides endpoints to track the status and progress of image processing jobs, from 'queued' to 'completed' or 'failed'.
- 🛡️ **Robust Error Handling**: Implements comprehensive error handling for file uploads, queue operations, and image processing steps.
- 🔒 **File Validation**: Ensures only allowed image formats are uploaded and processed, with configurable file size limits.

## Getting Started

### Installation

To get this project up and running locally, follow these steps:

1.  **Clone the Repository**:

    ```bash
    git clone https://github.com/eesuola/Image-Processing-service.git
    cd Image-Processing-service
    ```

2.  **Install Dependencies**:

    ```bash
    npm install
    # or yarn install
    ```

3.  **Environment Setup**:

    - Ensure you have **Redis** and **MinIO** (or an S3-compatible service) running and accessible. For local development, Docker can be used to quickly spin them up.
    - Create a `.env` file in the project root by copying `.env.example`:
      ```bash
      cp .env.example .env
      ```
    - Update the `.env` file with your specific configurations.

4.  **Build and Run**:
    - **Development Mode (with hot-reloading)**:
      ```bash
      npm run dev
      ```
    - **Production Mode (build then start)**:
      `bash
    npm run build
    npm start
    `
      The API server will start on `http://localhost:3000` (or your specified PORT).

### Environment Variables

All required environment variables are listed below with examples:

````env
PORT=3000
NODE_ENV=development

# Redis
REDIS_HOST=your-redis-host.cloud.redislabs.com
REDIS_PORT=16379
REDIS_PASSWORD=your-redis-password

# Storage (MinIO/S3 configuration)
USE_S3=false # Set to true to use AWS S3, false for local MinIO setup (as configured in minioStorage.ts)
S3_BUCKET_NAME=image-uploads



## API Documentation

### Base URL
`http://localhost:3000/api`

### Endpoints

#### POST /upload
Uploads an image file for asynchronous processing. The service queues the job and returns a job ID to track its status.

**Request**:
`multipart/form-data`
A file input named `image` is expected.

Example `curl` command:
```bash
curl -X POST \
  -H "Content-Type: multipart/form-data" \
  -F "image=@/path/to/your/image.jpg" \
  http://localhost:3000/api/upload
````

**Response**:
`HTTP/1.1 202 Accepted`

```json
{
  "message": "Image uploaded successfully and queued for processing",
  "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
  "statusUrl": "/upload/e745d276-1540-49d4-a892-a07333d8b345/status",
  "resultUrl": "/upload/e745d276-1540-49d4-a892-a07333d8b345/result"
}
```

**Errors**:

- `HTTP/1.1 400 Bad Request`: No file uploaded or only image files are allowed.
  ```json
  {
    "error": "No file uploaded"
  }
  ```
- `HTTP/1.1 500 Internal Server Error`: Failed to upload image due to an unexpected server issue.
  ```json
  {
    "error": "Failed to upload image"
  }
  ```

#### GET /upload/:id/status

Retrieves the current processing status and progress of a specific image job.

**Request**:
No body required. The `id` parameter is the `jobId` obtained from the `/upload` endpoint.

Example `curl` command:

```bash
curl http://localhost:3000/api/upload/e745d276-1540-49d4-a892-a07333d8b345/status
```

**Response**:
`HTTP/1.1 200 OK`

- **Job Queued/Processing**:
  ```json
  {
    "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
    "status": "processing",
    "progress": 33
  }
  ```
- **Job Completed**:
  ```json
  {
    "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
    "status": "completed",
    "progress": 100,
    "files": {
      "original": "http://localhost:9000/image-uploads/original/1701234567890-example.jpg",
      "resized": "http://localhost:9000/image-uploads/processed/example_resized.jpg",
      "compressed": "http://localhost:9000/image-uploads/processed/example_compressed.jpg",
      "thumbnail": "http://localhost:9000/image-uploads/processed/example_thumbnail.jpg"
    }
  }
  ```
- **Job Failed**:
  ```json
  {
    "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
    "status": "failed",
    "error": "Error message details"
  }
  ```

**Errors**:

- `HTTP/1.1 404 Not Found`: Job not found for the provided ID.
  ```json
  {
    "error": "Job not found"
  }
  ```

#### GET /upload/:id/result

Retrieves the final processed image URLs for a completed job. If the job is not yet completed, it will indicate its current status.

**Request**:
No body required. The `id` parameter is the `jobId`.

Example `curl` command:

```bash
curl http://localhost:3000/api/upload/e745d276-1540-49d4-a892-a07333d8b345/result
```

**Response**:
`HTTP/1.1 200 OK`

```json
{
  "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
  "status": "completed",
  "progress": 100,
  "files": {
    "original": "http://localhost:9000/image-uploads/original/1701234567890-example.jpg",
    "resized": "http://localhost:9000/image-uploads/processed/example_resized.jpg",
    "compressed": "http://localhost:9000/image-uploads/processed/example_compressed.jpg",
    "thumbnail": "http://localhost:9000/image-uploads/processed/example_thumbnail.jpg"
  }
}
```

**Errors**:

- `HTTP/1.1 404 Not Found`: Job not found for the provided ID.
  ```json
  {
    "error": "Job not found"
  }
  ```
- `HTTP/1.1 400 Bad Request`: Job not completed yet.
  ```json
  {
    "error": "Job not completed yet",
    "currentStatus": "processing",
    "statusUrl": "/upload/e745d276-1540-49d4-a892-a07333d8b345/status"
  }
  ```

#### GET /health

Checks the operational status of the API service.

**Request**:
No body required.

Example `curl` command:

```bash
curl http://localhost:3000/health
```

**Response**:
`HTTP/1.1 200 OK`

```json
{
  "status": "ok",
  "message": "Image processing service is running"
}
```

**Errors**:

- Potentially `HTTP/1.1 500 Internal Server Error` if the Express server itself is completely unresponsive, though a successful connection will always return `200 OK`.

## Usage

This service is designed for efficient, asynchronous image processing. Here’s a typical workflow:

1.  **Upload an Image**: Send a `POST` request to `/api/upload` with your image file. The service will return a `jobId`.
    - **Example (using Bruno):** Use the provided `Image processing/http---localhost-3000-api-upload.bru` file in Bruno. Set the URL to `http://localhost:3000/api/upload`, choose `multipart/form-data`, and select your image file for the `image` field.
2.  **Monitor Job Status**: Periodically check the processing status using `GET /api/upload/:id/status` with the `jobId`.
    - **Example (using Bruno):** Use `Image processing/Get status.bru`. Update the URL to include the `jobId` returned from the upload, e.g., `http://localhost:3000/api/upload/YOUR_JOB_ID/status`.
3.  **Retrieve Results**: Once the status endpoint shows `status: "completed"`, retrieve the URLs of the processed images (resized, compressed, thumbnail, and original) from `GET /api/upload/:id/result`.

## Technologies Used

| Technology                                                                                                                  | Description                                                   | Version   |
| :-------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------ | :-------- |
| ![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)           | Superset of JavaScript for type safety.                       | `5.1.6`   |
| ![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)                    | JavaScript runtime for server-side development.               | `20.4.5`+ |
| ![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)              | Fast, unopinionated, minimalist web framework for Node.js.    | `4.22.1`  |
| ![BullMQ](https://img.shields.io/badge/BullMQ-E74C3C?style=for-the-badge&logo=redis&logoColor=white)                        | Robust, fast, and reliable queue for Node.js based on Redis.  | `4.18.3`  |
| ![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white)                          | In-memory data structure store, used for BullMQ.              | N/A       |
| ![Sharp](https://img.shields.io/badge/Sharp-1E88E5?style=for-the-badge&logo=sharp&logoColor=white)                          | High-performance Node.js image processing.                    | `0.34.5`  |
| ![Multer](https://img.shields.io/badge/Multer-F0DB4F?style=for-the-badge&logo=node.js&logoColor=black)                      | Middleware for handling `multipart/form-data` (file uploads). | `2.0.2`   |
| ![AWS SDK for JavaScript](https://img.shields.io/badge/AWS%20SDK-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white) | Used for S3/MinIO client interaction.                         | `3.946.0` |
| ![dotenv](https://img.shields.io/badge/Dotenv-FFE0B2?style=for-the-badge&logo=dotenv&logoColor=black)                       | Loads environment variables from a `.env` file.               | `17.2.3`  |
| ![uuid](https://img.shields.io/badge/UUID-1A535A?style=for-the-badge&logo=uuid&logoColor=white)                             | Generates RFC compliant UUIDs.                                | `13.0.0`  |

## Contributing

We welcome contributions to enhance this image processing service! To contribute:

- 🍴 **Fork the repository**.
- 🌿 **Create a new branch** for your feature or bug fix: `git checkout -b feature/your-feature-name`.
- 💻 **Make your changes** and ensure they adhere to the project's coding style.
- ✅ **Write tests** for your new features or bug fixes.
- 📝 **Update documentation** as necessary.
- 💬 **Commit your changes** with clear and descriptive commit messages.
- ⬆️ **Push your branch** to your forked repository.
- 📬 **Open a pull request** to the `main` branch of this repository, describing your changes in detail.

## License

This project is licensed under the MIT License.

## Author

- **[Your Name Here]**
  - LinkedIn:(https://www.linkedin.com/in/opeyemi-eesuola-b80717b5/)
  - Twitter: [Your Twitter Handle]
  - Portfolio:(https://portfolio-rho-sooty-63.vercel.app/)

---

[![Node.js](https://img.shields.io/badge/Node.js-v20-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-v5-blue)](https://www.typescriptlang.org/)
[![Express.js](https://img.shields.io/badge/Express.js-v4-lightgrey)](https://expressjs.com/)
[![BullMQ](https://img.shields.io/badge/BullMQ-v4-red)](https://docs.bullmq.io/)
[![MinIO](https://img.shields.io/badge/MinIO-S3%20Compatible-blueviolet)](https://min.io/)
[![Build Status](https://img.shields.io/badge/Build-Passing-green)](https://github.com/eesuola/Image-Processing-service/actions)
