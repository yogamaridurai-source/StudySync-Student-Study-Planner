function StatCard({ title, value, subtitle, icon, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        {icon}
      </div>

      <p className="stat-title">{title}</p>

      <h2 className="stat-value">{value}</h2>

      <p className="stat-subtitle">{subtitle}</p>
    </div>
  );
}

export default StatCard;