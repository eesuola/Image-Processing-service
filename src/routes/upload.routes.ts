import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { imageQueue, ImageJobData } from "../queues/imageQueue";
import { jobStatuses } from "../workers/imageWorker";

const router = Router();


const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(process.cwd(), "uploads", "original"));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(
      path.extname(file.originalname).toLowerCase()
    );
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only image files are allowed"));
  },
});

router.post(
  "/upload",
  upload.single("image"),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const jobId = uuidv4();
      const jobData: ImageJobData = {
        jobId,
        originalPath: req.file.path,
        filename: req.file.filename,
      };

    
      jobStatuses.set(jobId, {
        status: "queued",
        progress: 0,
      });

    
      await imageQueue.add("process-image", jobData, {
        jobId,
      });

      res.status(202).json({
        message: "Image uploaded successfully and queued for processing",
        jobId,
        statusUrl: `/upload/${jobId}/status`,
        resultUrl: `/upload/${jobId}/result`,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload image" });
    }
  }
);

router.get("/upload/:id/status", (req: Request, res: Response) => {
  const { id } = req.params;

  const status = jobStatuses.get(id);

  if (!status) {
    return res.status(404).json({ error: "Job not found" });
  }

  res.json({
    jobId: id,
    ...status,
  });
});


router.get("/upload/:id/result", (req: Request, res: Response) => {
  const { id } = req.params;

  const status = jobStatuses.get(id);

  if (!status) {
    return res.status(404).json({ error: "Job not found" });
  }

  if (status.status !== "completed") {
    return res.status(400).json({
      error: "Job not completed yet",
      currentStatus: status.status,
      statusUrl: `/upload/${id}/status`,
    });
  }

  res.json({
    jobId: id,
    ...status,
  });
});

export default router;
