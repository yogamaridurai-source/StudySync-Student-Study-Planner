const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const flashcardController = require("../controllers/flashcardController");

router.use(authMiddleware);

router.get("/", flashcardController.getFlashcards);
router.post("/", flashcardController.addFlashcard);
router.put("/:id", flashcardController.updateFlashcard);
router.delete("/:id", flashcardController.deleteFlashcard);

module.exports = router;
