const Flashcard = require("../models/Flashcard");

// GET - Current user's flashcards
exports.getFlashcards = async (req, res) => {
  try {
    const flashcards = await Flashcard.find({
      userId: req.user.userId,
    }).sort({ createdAt: -1 });

    res.status(200).json(flashcards);
  } catch (error) {
    console.error("Get flashcards error:", error);
    res.status(500).json({ message: "Unable to fetch flashcards" });
  }
};

// POST - Create flashcard for current user
exports.addFlashcard = async (req, res) => {
  try {
    const { subject, front, back } = req.body;

    if (!subject?.trim() || !front?.trim() || !back?.trim()) {
      return res.status(400).json({
        message: "Subject, front and back are required",
      });
    }

    const flashcard = await Flashcard.create({
      userId: req.user.userId,
      subject: subject.trim(),
      front: front.trim(),
      back: back.trim(),
    });

    res.status(201).json(flashcard);
  } catch (error) {
    console.error("Create flashcard error:", error);
    res.status(500).json({ message: "Unable to create flashcard" });
  }
};

// PUT - Update only current user's flashcard
exports.updateFlashcard = async (req, res) => {
  try {
    const updates = {};
    ["subject", "front", "back"].forEach((field) => {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] !== "string" || !req.body[field].trim()) {
          return;
        }
        updates[field] = req.body[field].trim();
      }
    });

    const flashcard = await Flashcard.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!flashcard) {
      return res.status(404).json({ message: "Flashcard not found" });
    }

    res.status(200).json(flashcard);
  } catch (error) {
    console.error("Update flashcard error:", error);
    res.status(500).json({ message: "Unable to update flashcard" });
  }
};

// DELETE - Delete only current user's flashcard
exports.deleteFlashcard = async (req, res) => {
  try {
    const flashcard = await Flashcard.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!flashcard) {
      return res.status(404).json({ message: "Flashcard not found" });
    }

    res.status(200).json({ message: "Flashcard deleted successfully" });
  } catch (error) {
    console.error("Delete flashcard error:", error);
    res.status(500).json({ message: "Unable to delete flashcard" });
  }
};
