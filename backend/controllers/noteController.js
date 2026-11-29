const Note = require("../models/Note");

// GET - Logged-in user's notes
exports.getNotes = async (req, res) => {
  try {
    const notes = await Note.find({
      userId: req.user.userId,
    }).sort({ updatedAt: -1 });

    res.status(200).json(notes);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching notes",
      error: error.message,
    });
  }
};

// POST - Create note
exports.createNote = async (req, res) => {
  try {
    const { title, subject, content } = req.body;

    const note = await Note.create({
      userId: req.user.userId,
      title,
      subject,
      content,
    });

    res.status(201).json({
      message: "Note created successfully",
      note,
    });
  } catch (error) {
    res.status(400).json({
      message: "Error creating note",
      error: error.message,
    });
  }
};

// PUT - Update own note only
exports.updateNote = async (req, res) => {
  try {
    const { title, subject, content } = req.body;

    const note = await Note.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.userId,
      },
      {
        $set: {
          title,
          subject,
          content,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!note) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    res.status(200).json({
      message: "Note updated successfully",
      note,
    });
  } catch (error) {
    res.status(400).json({
      message: "Error updating note",
      error: error.message,
    });
  }
};

// DELETE - Delete own note only
exports.deleteNote = async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.userId,
    });

    if (!note) {
      return res.status(404).json({
        message: "Note not found",
      });
    }

    res.status(200).json({
      message: "Note deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      message: "Error deleting note",
      error: error.message,
    });
  }
};