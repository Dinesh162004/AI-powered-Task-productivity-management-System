import { Loader2, RefreshCw, Sparkles } from 'lucide-react';

export default function AiInsightsPanel({ insights, loading, error, onRefresh, onFocusTask }) {
  return (
    <aside className="card ai-panel" aria-label="AI productivity suggestions">
      <div className="ai-panel-header">
        <div className="ai-title-wrap">
          <Sparkles size={18} color="#4f46e5" />
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>AI Coach</h2>
          {insights && (
            <span className="ai-badge">
              {insights.isMock ? 'Mock AI' : insights.provider}
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onRefresh}
          disabled={loading}
          title="Refresh AI suggestions"
        >
          {loading ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
          Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRefresh}>
            Retry
          </button>
        </div>
      )}

      {loading && !insights && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <div className="skeleton" style={{ height: 52 }} />
          <div className="skeleton" style={{ height: 60 }} />
          <div className="skeleton" style={{ height: 60 }} />
        </div>
      )}

      {insights && (
        <>
          <p className="ai-summary">{insights.summary}</p>

          <div className="ai-suggestion-list">
            {insights.suggestions.map((item, idx) => (
              <div key={`${item.title}-${idx}`} className={`ai-suggestion-item type-${item.type || 'focus'}`}>
                <div className="ai-suggestion-title">{item.title}</div>
                <p className="ai-suggestion-detail">{item.detail}</p>
              </div>
            ))}
          </div>

          {insights.focusTaskId && (
            <button
              type="button"
              className="btn btn-ai btn-sm"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => onFocusTask(insights.focusTaskId)}
            >
              <Sparkles size={14} />
              Highlight Recommended Focus Task
            </button>
          )}
        </>
      )}
    </aside>
  );
}

