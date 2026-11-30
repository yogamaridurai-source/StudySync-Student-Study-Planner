
const API_URL = "https://studysync-backend-mtgo.onrender.com/api/tasks";

const getAuthHeaders = (includeContentType = false) => {
  const token = localStorage.getItem("studysyncToken");

  if (!token) {
    throw new Error("Please login to continue");
  }

  return {
    ...(includeContentType && {
      "Content-Type": "application/json",
    }),
    Authorization: `Bearer ${token}`,
  };
};

// GET TASKS
export const getTasks = async () => {
  const response = await fetch(API_URL, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Unable to fetch tasks");
  }

  return response.json();
};

// ADD TASK
export const addTask = async (task) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(task),
  });

  if (!response.ok) {
    throw new Error("Unable to add task");
  }

  return response.json();
};

// UPDATE TASK
export const updateTask = async (id, data) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    throw new Error("Unable to update task");
  }

  return response.json();
};

// DELETE TASK
export const deleteTask = async (id) => {
  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Unable to delete task");
  }

  return response.json();
};
