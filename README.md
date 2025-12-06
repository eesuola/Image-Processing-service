# Image Processing API with BullMQ

## Overview
This backend service is built with TypeScript, Node.js, and Express.js, leveraging BullMQ and Redis for robust asynchronous image processing. It provides a RESTful API for uploading images, which are then queued for resizing, compression, and thumbnail generation using Sharp.

## Features
- **BullMQ**: Implements a robust asynchronous task queuing system for efficient image processing.
- **Redis**: Serves as the high-performance message broker and storage for BullMQ queues, ensuring job persistence and reliability.
- **Express.js**: Provides a well-structured RESTful API for handling file uploads and retrieving real-time job statuses and results.
- **TypeScript**: Ensures enhanced code quality, type safety, improved maintainability, and scalability across the codebase.
- **Sharp**: Utilized for high-performance image manipulation, including resizing, compression, and thumbnail generation.
- **Multer**: Configured for handling `multipart/form-data` uploads, facilitating secure and efficient file reception.
- **UUID**: Generates unique identifiers for each image processing job, enabling easy tracking and retrieval.

## Getting Started
To get this service up and running locally, follow these steps.

### Installation
1.  **Clone the Repository**:
    ```bash
    git clone <repository-url>
    cd bullmq-tasks-queuing
    ```
2.  **Install Dependencies**:
    ```bash
    npm install
    ```
3.  **Build TypeScript**:
    ```bash
    npm run build
    ```
4.  **Set up Environment Variables**:
    Create a `.env` file in the project root and populate it based on the `.env.example` provided.
    
5.  **Start Redis Server**:
    Ensure a Redis server is running and accessible using the connection details specified in your `.env` file. For local development, you can run Redis via Docker:
    ```bash
    docker run -d -p 6379:6379 --name my-redis redis/redis-stack-server:latest
    ```
    Then update `REDIS_HOST` to `localhost` and `REDIS_PORT` to `6379` in your `.env`.

6.  **Start the Application**:
    To run in development mode with live reloading:
    ```bash
    npm run dev
    ```
    To run the compiled application:
    ```bash
    npm start
    ```

### Environment Variables
All required environment variables are listed below with example values. Create a `.env` file in the project root and configure these.

```
PORT=3000
NODE_ENV=development

# Redis Connection Details
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Storage Configuration (Local storage is default, S3 is optional)
USE_S3=false
S3_BUCKET_NAME=your-image-processing-bucket
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key-id
AWS_SECRET_ACCESS_KEY=your-aws-secret-access-key

# Rate Limiting (Not currently implemented in provided code, but configured in .env.example)
RATE_LIMIT_MAX_REQUESTS=10
RATE_LIMIT_WINDOW_MS=60000

# File Upload Limits
MAX_FILE_SIZE_MB=10
```

## API Documentation
### Base URL
`http://localhost:3000/api`

### Endpoints
#### `POST /upload`
Uploads an image file for processing. The image is queued, and a job ID is returned for status tracking.

**Request**:
`Content-Type`: `multipart/form-data`
`image`: Binary file (e.g., JPEG, PNG, GIF, WebP)

**Example Request (using curl)**:
```bash
curl -X POST \
  http://localhost:3000/api/upload \
  -H 'Content-Type: multipart/form-data' \
  -F 'image=@/path/to/your/image.jpg'
```

**Response**:
`HTTP Status`: `202 Accepted`
```json
{
  "message": "Image uploaded successfully and queued for processing",
  "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
  "statusUrl": "/upload/e745d276-1540-49d4-a892-a07333d8b345/status",
  "resultUrl": "/upload/e745d276-1540-49d4-a892-a07333d8b345/result"
}
```

**Errors**:
- `400 Bad Request`: No file uploaded or invalid file type (only image files are allowed).
  ```json
  { "error": "No file uploaded" }
  ```
- `500 Internal Server Error`: An unexpected error occurred on the server during upload or queuing.
  ```json
  { "error": "Failed to upload image" }
  ```

#### `GET /upload/:id/status`
Retrieves the current processing status and progress of a specific image job.

**Request**:
No payload. The `id` in the path is the `jobId` obtained from the `/upload` endpoint.

**Example Request**:
```
GET http://localhost:3000/api/upload/e745d276-1540-49d4-a892-a07333d8b345/status
```

**Response**:
`HTTP Status`: `200 OK`
```json
{
  "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
  "status": "processing",
  "progress": 66
}
```
Possible `status` values include: "queued", "processing", "completed", "failed".
If `status` is "failed", an `error` field will be present:
```json
{
  "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
  "status": "failed",
  "error": "Image processing failed due to invalid format."
}
```

**Errors**:
- `404 Not Found`: The specified `jobId` does not exist.
  ```json
  { "error": "Job not found" }
  ```

#### `GET /upload/:id/result`
Retrieves the results of a completed image processing job, including URLs to the original and processed images.

**Request**:
No payload. The `id` in the path is the `jobId`.

**Example Request**:
```
GET http://localhost:3000/api/upload/e745d276-1540-49d4-a892-a07333d8b345/result
```

**Response**:
`HTTP Status`: `200 OK`
```json
{
  "jobId": "e745d276-1540-49d4-a892-a07333d8b345",
  "status": "completed",
  "progress": 100,
  "files": {
    "original": "/uploads/original/1700000000000-sample-image.jpg",
    "resized": "/uploads/processed/sample-image_resized.jpg",
    "compressed": "/uploads/processed/sample-image_compressed.jpg",
    "thumbnail": "/uploads/processed/sample-image_thumbnail.jpg"
  }
}
```

**Errors**:
- `404 Not Found`: The specified `jobId` does not exist.
  ```json
  { "error": "Job not found" }
  ```
- `400 Bad Request`: The job has not yet completed processing.
  ```json
  {
    "error": "Job not completed yet",
    "currentStatus": "processing",
    "statusUrl": "/upload/e745d276-1540-49d4-a892-a07333d8b345/status"
  }
  ```

## Technologies
-   **Node.js**: JavaScript runtime environment
-   **TypeScript**: Statically typed superset of JavaScript
-   **Express.js**: Web application framework for Node.js
-   **BullMQ**: High-performance Node.js queue system built on Redis
-   **Redis**: In-memory data structure store, used as a message broker
-   **Sharp**: High-speed Node.js image processing library
-   **Multer**: Node.js middleware for handling `multipart/form-data`
-   **Dotenv**: Loads environment variables from a `.env` file
-   **UUID**: Generates RFC-compliant UUIDs

## Contributing
We welcome contributions to enhance this project. Please follow these guidelines:

1.  **Fork the repository**.
2.  **Create a new branch** for your feature or bug fix: `git checkout -b feature/your-feature-name`.
3.  **Make your changes**, ensuring they adhere to the project's coding style.
4.  **Write clear, concise commit messages**.
5.  **Submit a pull request** with a detailed description of your changes.

## Author
-   **Your Name** - [LinkedIn](https://www.linkedin.com/in/yourprofile) | [Twitter](https://twitter.com/yourhandle)

## Badges
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express.js](https://img.shields.io/badge/Express.js-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![BullMQ](https://img.shields.io/badge/BullMQ-FF5400?style=flat-square&logo=redis&logoColor=white)](https://bullmq.io/)
[![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat-square&logo=redis&logoColor=white)](https://redis.io/)

[![Readme was generated by Dokugen](https://img.shields.io/badge/Readme%20was%20generated%20by-Dokugen-brightgreen)](https://www.npmjs.com/package/dokugen)