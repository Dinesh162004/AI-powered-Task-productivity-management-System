import { ArrowUpDown, Plus, Search, X } from 'lucide-react';

export default function TaskToolbar({
  filters,
  categories,
  onChangeFilter,
  onResetFilters,
  onNewTask,
}) {
  const hasActiveFilters =
    filters.search ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.overdue;

  return (
    <section className="card toolbar" aria-label="Search and filter tasks">
      <div className="toolbar-top">
        <div className="search-box">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search tasks by title, description, or category..."
            value={filters.search}
            onChange={(e) => onChangeFilter('search', e.target.value)}
            aria-label="Search tasks"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChangeFilter('search', '')}
              aria-label="Clear search"
              style={{
                position: 'absolute',
                right: '0.55rem',
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'none',
                color: 'var(--text-muted)',
                padding: '0.2rem',
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>

        <button type="button" className="btn btn-primary" onClick={onNewTask}>
          <Plus size={16} />
          Add Task
        </button>
      </div>

      <div className="toolbar-filters">
        <select
          className="filter-select"
          value={filters.status}
          onChange={(e) => onChangeFilter('status', e.target.value)}
          aria-label="Filter by status"
        >
          <option value="all">All Statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <select
          className="filter-select"
          value={filters.priority}
          onChange={(e) => onChangeFilter('priority', e.target.value)}
          aria-label="Filter by priority"
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          className="filter-select"
          value={filters.category}
          onChange={(e) => onChangeFilter('category', e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`overdue-toggle ${filters.overdue ? 'active' : ''}`}
          onClick={() => onChangeFilter('overdue', !filters.overdue)}
        >
          Overdue Only
        </button>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <select
            className="filter-select"
            value={filters.sortBy}
            onChange={(e) => onChangeFilter('sortBy', e.target.value)}
            aria-label="Sort tasks by"
          >
            <option value="createdAt">Sort: Created Date</option>
            <option value="deadline">Sort: Deadline</option>
            <option value="priority">Sort: Priority</option>
            <option value="title">Sort: Title</option>
            <option value="status">Sort: Status</option>
          </select>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onChangeFilter('sortOrder', filters.sortOrder === 'asc' ? 'desc' : 'asc')}
            title={`Sort direction: ${filters.sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
          >
            <ArrowUpDown size={14} />
            {filters.sortOrder === 'asc' ? 'Asc' : 'Desc'}
          </button>

          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onResetFilters}>
              Reset
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

