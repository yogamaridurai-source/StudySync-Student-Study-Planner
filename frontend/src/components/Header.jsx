function Header() {
  return (
    <header className="header">
      <div>
        <p className="header-label">STUDENT WORKSPACE</p>
        <h2>My Dashboard</h2>
      </div>

      <div className="header-right">
        <span className="today-label">
          📅 {new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>

        <div className="avatar">S</div>
      </div>
    </header>
  );
}

export default Header;