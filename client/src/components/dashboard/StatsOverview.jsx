import { AlertCircle, CheckCircle2, Clock, ListTodo } from 'lucide-react';

export default function StatsOverview({ stats, loading }) {
  if (loading && !stats) {
    return (
      <section className="card stats-section">
        <div className="skeleton" style={{ height: 24, width: 180 }} />
        <div className="stats-cards">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: 76 }} />
          ))}
        </div>
        <div className="skeleton" style={{ height: 34 }} />
      </section>
    );
  }

  const total = stats?.total ?? 0;
  const completed = stats?.completed ?? 0;
  const inProgress = stats?.inProgress ?? 0;
  const overdue = stats?.overdue ?? 0;
  const completionRate = stats?.completionRate ?? 0;
  const categories = stats?.categories ?? [];

  return (
    <section className="card stats-section" aria-label="Task statistics">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Productivity Overview</h2>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {stats?.dueSoon ? `${stats.dueSoon} due within 48h` : 'On schedule'}
        </span>
      </div>

      <div className="stats-cards">
        <div className="stat-tile">
          <span className="stat-label">
            Total Tasks <ListTodo size={15} color="#4f46e5" />
          </span>
          <span className="stat-value">{total}</span>
        </div>

        <div className="stat-tile">
          <span className="stat-label">
            In Progress <Clock size={15} color="#0284c7" />
          </span>
          <span className="stat-value">{inProgress}</span>
        </div>

        <div className="stat-tile">
          <span className="stat-label">
            Completed <CheckCircle2 size={15} color="#16a34a" />
          </span>
          <span className="stat-value" style={{ color: 'var(--success)' }}>
            {completed}
          </span>
        </div>

        <div className="stat-tile">
          <span className="stat-label">
            Overdue <AlertCircle size={15} color="#dc2626" />
          </span>
          <span className="stat-value" style={{ color: overdue > 0 ? 'var(--danger)' : 'var(--text)' }}>
            {overdue}
          </span>
        </div>
      </div>

      <div className="progress-card">
        <div className="progress-header">
          <span>Overall Completion Progress</span>
          <span>{completionRate}%</span>
        </div>
        <div className="progress-track" role="progressbar" aria-valuenow={completionRate} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${completionRate}%` }} />
        </div>

        {categories.length > 0 && (
          <div className="category-chips">
            {categories.slice(0, 5).map((cat) => (
              <span key={cat.name} className="category-stat-chip">
                {cat.name}: {cat.completed}/{cat.total}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

