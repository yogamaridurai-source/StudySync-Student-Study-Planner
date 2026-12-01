
function Header({ isAuthenticated = false, onLoginRequest }) {
  const today = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <header className="header">
      <div>
        <p className="header-label">
          {isAuthenticated ? "STUDENT WORKSPACE" : "WELCOME TO STUDYSYNC"}
        </p>

        <h2>My Dashboard</h2>
      </div>

      <div className="header-right">
        <span className="today-label">
          📅 {today}
        </span>

        {isAuthenticated ? (
          <div className="avatar">S</div>
        ) : (
          <button
            type="button"
            className="header-login-button"
            onClick={onLoginRequest}
          >
            Login
          </button>
        )}
      </div>
    </header>
  );
}

export default Header;
