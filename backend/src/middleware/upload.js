import multer from "multer";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Keeps the uploaded image in memory only. It is never written to disk.
export const uploadPrescription = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (req, file, cb) => {
        if (ALLOWED_TYPES.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(Object.assign(new Error("Upload a JPG, PNG, or WebP image"), { status: 400 }));
        }
    },
}).single("prescription"); // the form field name the frontend must use