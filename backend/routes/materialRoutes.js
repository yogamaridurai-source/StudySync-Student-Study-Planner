
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const materialController = require("../controllers/materialController");

router.use(authMiddleware);

router.get("/", materialController.getMaterials);

// Protected file access
router.get("/file/:id", materialController.accessMaterialFile);

// Upload with file validation
router.post("/", (req, res, next) => {
  materialController.upload.single("file")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "File size must be 10 MB or less"
            : error.message,
      });
    }

    next();
  });
}, materialController.createMaterial);

router.put("/:id", materialController.updateMaterial);

router.delete("/:id", materialController.deleteMaterial);

module.exports = router;
