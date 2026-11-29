
function TaskList({ tasks = [], onToggle, onDelete }) {
  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📚</div>
        <h3>No tasks yet</h3>
        <p>Add your first study task to get started!</p>
      </div>
    );
  }

  return (
    <div className="task-list">
      {tasks.map((task) => (
        <div className="task-item" key={task._id}>
          <button
            type="button"
            className={`task-check ${
              task.completed ? "checked" : ""
            }`}
            onClick={() => onToggle(task)}
            title="Mark task as completed"
          >
            {task.completed ? "✓" : ""}
          </button>

          <div className="task-info">
            <h4 className={task.completed ? "completed-text" : ""}>
              {task.title}
            </h4>

            <p>
              {task.subject}
              {task.dueDate && ` • Due ${task.dueDate}`}
            </p>
          </div>

          <span
            className={`priority ${
              (task.priority || "medium").toLowerCase()
            }`}
          >
            {task.priority || "Medium"}
          </span>

          <button
            type="button"
            className="delete-btn"
            onClick={() => onDelete(task._id)}
            title="Delete task"
          >
            🗑
          </button>
        </div>
      ))}
    </div>
  );
}

export default TaskList;
