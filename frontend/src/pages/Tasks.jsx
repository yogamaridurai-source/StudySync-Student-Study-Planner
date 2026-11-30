
import { useEffect, useState } from "react";
import TaskList from "../components/TaskList";

const API_URL = "https://studysync-backend-mtgo.onrender.com/api/tasks";

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // GET TASKS
  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("studysyncToken");

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load tasks");
      }

      setTasks(Array.isArray(data) ? data : data.tasks || []);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  // TOGGLE TASK
  const handleToggle = async (task) => {
    try {
      const token = localStorage.getItem("studysyncToken");

      const response = await fetch(`${API_URL}/${task._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          completed: !task.completed,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update task");
      }

      setTasks((previousTasks) =>
        previousTasks.map((item) =>
          item._id === task._id
            ? { ...item, completed: !task.completed }
            : item
        )
      );
    } catch (err) {
      setError(err.message || "Unable to update task");
    }
  };

  // DELETE TASK
  const handleDelete = async (taskId) => {
    try {
      const token = localStorage.getItem("studysyncToken");

      const response = await fetch(`${API_URL}/${taskId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete task");
      }

      setTasks((previousTasks) =>
        previousTasks.filter((task) => task._id !== taskId)
      );
    } catch (err) {
      setError(err.message || "Unable to delete task");
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2>My Tasks</h2>
          <p>Manage and track your study tasks</p>
        </div>

        <button type="button" onClick={fetchTasks}>
          Refresh
        </button>
      </div>

      {error && (
        <p className="error-message">
          {error}
        </p>
      )}

      {loading ? (
        <p>Loading tasks...</p>
      ) : (
        <TaskList
          tasks={tasks}
          onToggle={handleToggle}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

export default Tasks;
