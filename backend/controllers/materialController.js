
const Material = require("../models/Material");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const uploadDir = path.join(__dirname, "..", "uploads", "materials");

fs.mkdirSync(uploadDir, { recursive: true });

const allowedExtensions = [
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".txt",
];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName =
      `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;

    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (!allowedExtensions.includes(extension)) {
    return cb(
      new Error("Unsupported file type. Please upload an allowed file.")
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

const removeUploadedFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// GET - logged-in user's materials only
const getMaterials = async (req, res) => {
  try {
    const materials = await Material.find({
      userId: req.user.userId,
    }).sort({ createdAt: -1 });

    res.status(200).json(materials);
  } catch (error) {
    res.status(500).json({ message: "Unable to load materials" });
  }
};

// POST - upload material for logged-in user
const createMaterial = async (req, res) => {
  try {
    const { title, subject, description } = req.body;

    if (!title?.trim() || !subject?.trim()) {
      if (req.file) removeUploadedFile(req.file.path);

      return res.status(400).json({
        message: "Title and subject are required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please select a file to upload",
      });
    }

    const extension = path.extname(req.file.originalname).toLowerCase();

    const material = await Material.create({
      userId: req.user.userId,
      title: title.trim(),
      subject: subject.trim(),
      description: description?.trim() || "",
      fileName: path.basename(req.file.originalname),
      storedFileName: req.file.filename,
      filePath: req.file.path,
      fileType: extension,
      fileSize: req.file.size,
    });

    res.status(201).json({
      message: "Material uploaded successfully",
      material,
    });
  } catch (error) {
    if (req.file) removeUploadedFile(req.file.path);

    res.status(500).json({
      message: "Unable to upload material",
    });
  }
};

// PUT - update only the owner's material details
const updateMaterial = async (req, res) => {
  try {
    const { title, subject, description } = req.body;

    if (!title?.trim() || !subject?.trim()) {
      return res.status(400).json({
        message: "Title and subject are required",
      });
    }

    const material = await Material.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId,
      },
      {
        $set: {
          title: title.trim(),
          subject: subject.trim(),
          description: description?.trim() || "",
        },
      },
      { new: true, runValidators: true }
    );

    if (!material) {
      return res.status(404).json({
        message: "Material not found",
      });
    }

    res.status(200).json({
      message: "Material updated successfully",
      material,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update material",
    });
  }
};

// DELETE - only owner can delete material
const deleteMaterial = async (req, res) => {
  try {
    const material = await Material.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!material) {
      return res.status(404).json({
        message: "Material not found",
      });
    }

    removeUploadedFile(material.filePath);

    res.status(200).json({
      message: "Material deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to delete material",
    });
  }
};

// GET - view/download file after checking ownership
const accessMaterialFile = async (req, res) => {
  try {
    const material = await Material.findOne({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!material) {
      return res.status(404).json({
        message: "Material not found",
      });
    }

    if (!fs.existsSync(material.filePath)) {
      return res.status(404).json({
        message: "Uploaded file not found on server",
      });
    }

    res.sendFile(
      path.resolve(material.filePath),
      {
        headers: {
          "Content-Disposition": `inline; filename="${encodeURIComponent(
            material.fileName
          )}"`,
        },
      },
      (error) => {
        if (error && !res.headersSent) {
          res.status(500).json({
            message: "Unable to open file",
          });
        }
      }
    );
  } catch (error) {
    res.status(500).json({
      message: "Unable to access file",
    });
  }
};

module.exports = {
  upload,
  getMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  accessMaterialFile,
};
