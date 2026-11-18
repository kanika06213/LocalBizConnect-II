const express = require("express");
const upload = require("../middleware/uploadMiddleware");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// POST /api/upload
// Accepts single image file under field name 'image'
router.post("/", protect, (req, res, next) => {
    upload.single("image")(req, res, (err) => {
        if (err) {
            return res.status(400).json({ message: err.message });
        }
        if (!req.file) {
            return res.status(400).json({ message: "No image file provided" });
        }
        // Normalize path for web URLs
        const fileUrl = `/uploads/${req.file.filename}`;
        return res.status(200).json({
            message: "Image uploaded successfully",
            url: fileUrl,
            filename: req.file.filename,
            size: req.file.size
        });
    });
});

module.exports = router;
