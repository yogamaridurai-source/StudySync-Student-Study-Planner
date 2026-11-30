
import { useEffect, useState } from "react";
import "../App.css";

const QUIZ_API = "https://studysync-backend-mtgo.onrender.com/api/quizzes";
const FLASHCARD_API = "https://studysync-backend-mtgo.onrender.com/api/flashcards";

function QuizFlashcards() {
  // Attach the logged-in user's JWT to every API request
  const authFetch = (url, options = {}) => {
    const token = localStorage.getItem("studysyncToken");

    return fetch(url, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });
  };


  const [activeTab, setActiveTab] = useState("quiz");

  // QUIZ STATES
  const [quizzes, setQuizzes] = useState([]);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizSubject, setQuizSubject] = useState("");
  const [quizDescription, setQuizDescription] = useState("");
  const [questions, setQuestions] = useState([]);

  const [questionText, setQuestionText] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctAnswer, setCorrectAnswer] = useState("");

  const [editingQuiz, setEditingQuiz] = useState(null);
  const [playingQuiz, setPlayingQuiz] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [history, setHistory] = useState([]);

  // FLASHCARD STATES
  const [flashcards, setFlashcards] = useState([]);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [flashSubject, setFlashSubject] = useState("");
  const [editingFlashcard, setEditingFlashcard] = useState(null);
  const [flippedCards, setFlippedCards] = useState({});

  const [loading, setLoading] = useState(false);

  // LOAD DATA
  useEffect(() => {
    fetchQuizzes();
    fetchFlashcards();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const response = await authFetch(QUIZ_API);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load quizzes");
      }

      setQuizzes(Array.isArray(data) ? data : data.quizzes || []);
    } catch (error) {
      console.error("Quiz loading error:", error);
    }
  };

  const fetchFlashcards = async () => {
    try {
      const response = await authFetch(FLASHCARD_API);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load flashcards");
      }

      setFlashcards(
        Array.isArray(data) ? data : data.flashcards || []
      );
    } catch (error) {
      console.error("Flashcard loading error:", error);
    }
  };

  // ADD QUESTION TO QUIZ FORM
  const addQuestion = () => {
    if (!questionText.trim()) {
      alert("Enter your question");
      return;
    }

    if (options.some((option) => !option.trim())) {
      alert("Fill all four options");
      return;
    }

    if (!correctAnswer) {
      alert("Select the correct answer");
      return;
    }

    setQuestions([
      ...questions,
      {
        question: questionText,
        options: [...options],
        correctAnswer,
      },
    ]);

    setQuestionText("");
    setOptions(["", "", "", ""]);
    setCorrectAnswer("");
  };

  const removeQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  // SAVE QUIZ
  const saveQuiz = async (e) => {
    e.preventDefault();

    if (!quizTitle.trim() || !quizSubject.trim()) {
      alert("Enter quiz title and subject");
      return;
    }

    if (questions.length === 0) {
      alert("Add at least one question");
      return;
    }

    const quizData = {
      title: quizTitle,
      subject: quizSubject,
      description: quizDescription,
      questions,
    };

    try {
      setLoading(true);

      const url = editingQuiz
        ? `${QUIZ_API}/${editingQuiz._id}`
        : QUIZ_API;

      const response = await authFetch(url, {
        method: editingQuiz ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(quizData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save quiz");
      }

      alert(editingQuiz ? "Quiz updated successfully!" : "Quiz created successfully!");

      resetQuizForm();
      fetchQuizzes();
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetQuizForm = () => {
    setQuizTitle("");
    setQuizSubject("");
    setQuizDescription("");
    setQuestions([]);
    setQuestionText("");
    setOptions(["", "", "", ""]);
    setCorrectAnswer("");
    setEditingQuiz(null);
  };

  // EDIT QUIZ
  const editQuiz = (quiz) => {
    setEditingQuiz(quiz);
    setQuizTitle(quiz.title);
    setQuizSubject(quiz.subject);
    setQuizDescription(quiz.description || "");
    setQuestions(quiz.questions || []);
    setPlayingQuiz(null);
    setQuizResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // DELETE QUIZ
  const deleteQuiz = async (id) => {
    if (!window.confirm("Are you sure you want to delete this quiz?")) {
      return;
    }

    try {
      const response = await authFetch(`${QUIZ_API}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete quiz");
      }

      alert("Quiz deleted successfully!");
      fetchQuizzes();
    } catch (error) {
      alert(error.message);
    }
  };

  // START QUIZ
  const startQuiz = (quiz) => {
    setPlayingQuiz(quiz);
    setSelectedAnswers({});
    setQuizResult(null);
    setHistory([]);
  };

  // SELECT ANSWER
  const selectAnswer = (questionIndex, answer) => {
    setSelectedAnswers((previous) => ({
      ...previous,
      [questionIndex]: answer,
    }));
  };

  // SUBMIT QUIZ
  const submitQuiz = async () => {
    if (
      Object.keys(selectedAnswers).length !==
      playingQuiz.questions.length
    ) {
      alert("Please answer all questions");
      return;
    }

    const answers = playingQuiz.questions.map(
      (_, index) => selectedAnswers[index]
    );

    try {
      const response = await authFetch(
        `${QUIZ_API}/${playingQuiz._id}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ answers }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit quiz");
      }

      setQuizResult(data.attempt || data);
      setPlayingQuiz(null);
      fetchQuizzes();
    } catch (error) {
      alert(error.message);
    }
  };

  // QUIZ HISTORY
  const viewHistory = async (quiz) => {
    try {
      const response = await authFetch(
        `${QUIZ_API}/${quiz._id}/attempts`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load history");
      }

      setHistory(Array.isArray(data) ? data : data.attempts || []);
      setPlayingQuiz(null);
      setQuizResult(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      alert(error.message);
    }
  };

  // CREATE / UPDATE FLASHCARD
  const saveFlashcard = async (e) => {
    e.preventDefault();

    if (!front.trim() || !back.trim() || !flashSubject.trim()) {
      alert("Fill all flashcard fields");
      return;
    }

    const flashcardData = {
      front,
      back,
      subject: flashSubject,
    };

    try {
      setLoading(true);

      const url = editingFlashcard
        ? `${FLASHCARD_API}/${editingFlashcard._id}`
        : FLASHCARD_API;

      const response = await authFetch(url, {
        method: editingFlashcard ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(flashcardData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save flashcard");
      }

      alert(
        editingFlashcard
          ? "Flashcard updated successfully!"
          : "Flashcard created successfully!"
      );

      resetFlashcardForm();
      fetchFlashcards();
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetFlashcardForm = () => {
    setFront("");
    setBack("");
    setFlashSubject("");
    setEditingFlashcard(null);
  };

  // EDIT FLASHCARD
  const editFlashcard = (card) => {
    setEditingFlashcard(card);
    setFront(card.front);
    setBack(card.back);
    setFlashSubject(card.subject);
  };

  // DELETE FLASHCARD
  const deleteFlashcard = async (id) => {
    if (!window.confirm("Delete this flashcard?")) return;

    try {
      const response = await authFetch(`${FLASHCARD_API}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete flashcard");
      }

      alert("Flashcard deleted successfully!");
      fetchFlashcards();
    } catch (error) {
      alert(error.message);
    }
  };

  // FLIP FLASHCARD
  const flipCard = (id) => {
    setFlippedCards((previous) => ({
      ...previous,
      [id]: !previous[id],
    }));
  };

  return (
    <div className="page-container quiz-flashcards-page">

      <div className="page-heading">
        <div>
          <h1>Quiz & Flashcards</h1>
          <p>Test your knowledge and improve your learning.</p>
        </div>
      </div>

      {/* TABS */}
      <div className="qf-tabs">
        <button
          className={activeTab === "quiz" ? "qf-tab active" : "qf-tab"}
          onClick={() => {
            setActiveTab("quiz");
            setPlayingQuiz(null);
            setQuizResult(null);
            setHistory([]);
          }}
        >
          📝 Quizzes
        </button>

        <button
          className={activeTab === "flashcards" ? "qf-tab active" : "qf-tab"}
          onClick={() => {
            setActiveTab("flashcards");
            setPlayingQuiz(null);
            setQuizResult(null);
            setHistory([]);
          }}
        >
          🗂️ Flashcards
        </button>
      </div>

      {/* QUIZ SECTION */}
      {activeTab === "quiz" && (
        <div className="qf-content">

          {playingQuiz ? (
            <div className="qf-panel">
              <button
                className="qf-back-btn"
                onClick={() => setPlayingQuiz(null)}
              >
                ← Back to Quizzes
              </button>

              <h2>{playingQuiz.title}</h2>
              <p>{playingQuiz.subject}</p>

              {playingQuiz.questions.map((q, index) => (
                <div className="qf-question-card" key={index}>
                  <h3>
                    {index + 1}. {q.question}
                  </h3>

                  <div className="qf-options">
                    {q.options.map((option, optionIndex) => (
                      <label className="qf-option" key={optionIndex}>
                        <input
                          type="radio"
                          name={`question-${index}`}
                          checked={selectedAnswers[index] === option}
                          onChange={() =>
                            selectAnswer(index, option)
                          }
                        />
                        {option}
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <button className="qf-primary-btn" onClick={submitQuiz}>
                Submit Quiz
              </button>
            </div>
          ) : quizResult ? (
            <div className="qf-panel qf-result">
              <h2>Quiz Completed!</h2>
              <div className="qf-score">
                {quizResult.score ?? 0}%
              </div>
              <h3>
                {quizResult.correctAnswers ?? 0} /{" "}
                {quizResult.totalQuestions ?? 0} Correct Answers
              </h3>

              <button
                className="qf-primary-btn"
                onClick={() => setQuizResult(null)}
              >
                Back to Quizzes
              </button>
            </div>
          ) : history.length > 0 ? (
            <div className="qf-panel">
              <button
                className="qf-back-btn"
                onClick={() => setHistory([])}
              >
                ← Back
              </button>

              <h2>Quiz History</h2>

              {history.map((item, index) => (
                <div className="qf-history-card" key={item._id || index}>
                  <h3>{item.quizTitle}</h3>
                  <p>Score: {item.score}%</p>
                  <p>
                    Correct: {item.correctAnswers} / {item.totalQuestions}
                  </p>
                  <small>
                    {item.createdAt
                      ? new Date(item.createdAt).toLocaleString()
                      : ""}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* QUIZ FORM */}
              <div className="qf-panel">
                <h2>
                  {editingQuiz ? "Edit Quiz" : "Create New Quiz"}
                </h2>

                <form onSubmit={saveQuiz}>
                  <div className="qf-form-grid">
                    <div>
                      <label>Quiz Title</label>
                      <input
                        type="text"
                        value={quizTitle}
                        onChange={(e) => setQuizTitle(e.target.value)}
                        placeholder="Enter quiz title"
                        required
                      />
                    </div>

                    <div>
                      <label>Subject</label>
                      <input
                        type="text"
                        value={quizSubject}
                        onChange={(e) => setQuizSubject(e.target.value)}
                        placeholder="Enter subject"
                        required
                      />
                    </div>
                  </div>

                  <label>Description</label>
                  <textarea
                    value={quizDescription}
                    onChange={(e) =>
                      setQuizDescription(e.target.value)
                    }
                    placeholder="Enter quiz description"
                    rows="3"
                  />

                  <div className="qf-question-builder">
                    <h3>Add Questions</h3>

                    <label>Question</label>
                    <input
                      type="text"
                      value={questionText}
                      onChange={(e) =>
                        setQuestionText(e.target.value)
                      }
                      placeholder="Enter your question"
                    />

                    <label>Options</label>

                    {options.map((option, index) => (
                      <input
                        key={index}
                        type="text"
                        value={option}
                        placeholder={`Option ${index + 1}`}
                        onChange={(e) => {
                          const updated = [...options];
                          updated[index] = e.target.value;
                          setOptions(updated);
                        }}
                      />
                    ))}

                    <label>Correct Answer</label>
                    <select
                      value={correctAnswer}
                      onChange={(e) =>
                        setCorrectAnswer(e.target.value)
                      }
                    >
                      <option value="">Select correct answer</option>
                      {options
                        .filter((option) => option.trim())
                        .map((option, index) => (
                          <option value={option} key={index}>
                            {option}
                          </option>
                        ))}
                    </select>

                    <button
                      type="button"
                      className="qf-secondary-btn"
                      onClick={addQuestion}
                    >
                      + Add Question
                    </button>
                  </div>

                  {questions.length > 0 && (
                    <div className="qf-added-questions">
                      <h3>Added Questions ({questions.length})</h3>

                      {questions.map((q, index) => (
                        <div className="qf-added-item" key={index}>
                          <span>
                            {index + 1}. {q.question}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeQuestion(index)}
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="qf-button-row">
                    <button
                      type="submit"
                      className="qf-primary-btn"
                      disabled={loading}
                    >
                      {loading
                        ? "Saving..."
                        : editingQuiz
                        ? "Update Quiz"
                        : "Save Quiz"}
                    </button>

                    {editingQuiz && (
                      <button
                        type="button"
                        className="qf-secondary-btn"
                        onClick={resetQuizForm}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {/* QUIZ LIST */}
              <div className="qf-panel">
                <h2>Available Quizzes ({quizzes.length})</h2>

                {quizzes.length === 0 ? (
                  <p className="qf-empty">
                    No quizzes created yet. Create your first quiz!
                  </p>
                ) : (
                  <div className="qf-card-grid">
                    {quizzes.map((quiz) => (
                      <div className="qf-quiz-card" key={quiz._id}>
                        <h3>{quiz.title}</h3>
                        <p>{quiz.subject}</p>
                        <p>{quiz.description}</p>
                        <small>
                          {quiz.questions?.length || 0} Questions
                        </small>

                        <div className="qf-card-actions">
                          <button
                            onClick={() => startQuiz(quiz)}
                          >
                            Start
                          </button>
                          <button
                            onClick={() => editQuiz(quiz)}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteQuiz(quiz._id)}
                          >
                            Delete
                          </button>
                          <button
                            onClick={() => viewHistory(quiz)}
                          >
                            History
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* FLASHCARDS SECTION */}
      {activeTab === "flashcards" && (
        <div className="qf-content">

          <div className="qf-panel">
            <h2>
              {editingFlashcard
                ? "Edit Flashcard"
                : "Create New Flashcard"}
            </h2>

            <form onSubmit={saveFlashcard}>
              <label>Subject</label>
              <input
                type="text"
                value={flashSubject}
                onChange={(e) => setFlashSubject(e.target.value)}
                placeholder="Enter subject"
                required
              />

              <label>Question / Front Side</label>
              <textarea
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="Enter question or term"
                rows="3"
                required
              />

              <label>Answer / Back Side</label>
              <textarea
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="Enter answer or explanation"
                rows="3"
                required
              />

              <div className="qf-button-row">
                <button
                  type="submit"
                  className="qf-primary-btn"
                  disabled={loading}
                >
                  {loading
                    ? "Saving..."
                    : editingFlashcard
                    ? "Update Flashcard"
                    : "Save Flashcard"}
                </button>

                {editingFlashcard && (
                  <button
                    type="button"
                    className="qf-secondary-btn"
                    onClick={resetFlashcardForm}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="qf-panel">
            <h2>My Flashcards ({flashcards.length})</h2>

            {flashcards.length === 0 ? (
              <p className="qf-empty">
                No flashcards yet. Create your first flashcard!
              </p>
            ) : (
              <div className="qf-card-grid">
                {flashcards.map((card) => (
                  <div className="qf-flashcard-wrapper" key={card._id}>
                    <div
                      className="qf-flashcard"
                      onClick={() => flipCard(card._id)}
                    >
                      <small>{card.subject}</small>

                      <h3>
                        {flippedCards[card._id]
                          ? card.back
                          : card.front}
                      </h3>

                      <p>
                        {flippedCards[card._id]
                          ? "Answer"
                          : "Click to reveal answer"}
                      </p>
                    </div>

                    <div className="qf-card-actions">
                      <button
                        onClick={() => editFlashcard(card)}
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteFlashcard(card._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default QuizFlashcards;
