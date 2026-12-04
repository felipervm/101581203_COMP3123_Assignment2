const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads"));
fs.mkdirSync(uploadDir, { recursive: true });

const allowed = new Map([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, crypto.randomUUID() + allowed.get(file.mimetype)),
});

const uploadOne = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 12 },
  fileFilter: (_req, file, cb) => {
    if (!allowed.has(file.mimetype)) {
      const error = new Error("Profile picture must be JPEG, PNG or WebP");
      error.status = 400;
      return cb(error);
    }
    cb(null, true);
  },
}).single("profile_picture");

function removeTemp(req) {
  if (req.file?.path) {
    fs.promises.unlink(req.file.path).catch(() => {});
  }
}

function signatureValid(bytes, mimetype) {
  if (mimetype === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (mimetype === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (mimetype === "image/webp") return bytes.toString("ascii",0,4)==="RIFF" && bytes.toString("ascii",8,12)==="WEBP";
  return false;
}

function uploadPhoto(req, res, next) {
  uploadOne(req, res, async error => {
    if (error) {
      removeTemp(req);
      return res.status(400).json({ success: false, message:
        error.code === "LIMIT_FILE_SIZE" ? "Profile picture must be 2 MB or smaller" : error.message });
    }
    if (!req.file) return next();
    try {
      const fd = await fs.promises.open(req.file.path, "r");
      const bytes = Buffer.alloc(12);
      try { await fd.read(bytes, 0, 12, 0); } finally { await fd.close(); }
      if (!signatureValid(bytes, req.file.mimetype)) {
        removeTemp(req);
        return res.status(400).json({ success: false, message: "Invalid image file content" });
      }
      next();
    } catch (e) {
      removeTemp(req);
      next(e);
    }
  });
}

function deletePicture(url) {
  if (typeof url !== "string" || !/^\/uploads\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(url)) return;
  const filename = path.basename(url);
  fs.promises.unlink(path.join(uploadDir, filename)).catch(() => {});
}

module.exports = { uploadDir, uploadPhoto, removeTemp, deletePicture };
