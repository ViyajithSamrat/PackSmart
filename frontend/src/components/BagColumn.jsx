import ItemCard from './ItemCard';
import WeightBar from './WeightBar';

export default function BagColumn({
  title, items = [], used = 0, limit = 0, onToggle,
  accent = 'indigo', emptyMsg, checklistMode = false, packedSet, onPackToggle,
}) {
  const accentColor = accent === 'violet' ? '#a78bfa' : '#818cf8';

  if (limit <= 0 && (!items || items.length === 0)) {
    return (
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 16,
        overflow: 'hidden',
      }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '0.95rem', color: accentColor }}>
            {title}
          </h3>
        </div>
        <div style={{ padding: '40px 20px', textAlign: 'center' }}>
          <span style={{ fontSize: '2.5rem', opacity: 0.25, display: 'block', marginBottom: 10 }}>🚫</span>
          <p style={{ color: 'var(--text-3)', fontSize: '0.85rem' }}>{emptyMsg || 'No bag configured'}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 16,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Header */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)', background: `${accentColor}08` }}>
        <h3 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: '0.95rem', color: accentColor, display: 'flex', alignItems: 'center', gap: 8 }}>
          {title}
          <span style={{ fontSize: '0.72rem', color: 'var(--text-3)', fontWeight: 500 }}>
            {items.length} item{items.length !== 1 ? 's' : ''}
          </span>
        </h3>
      </div>

      {/* WeightBar */}
      <div style={{ padding: '14px 20px 10px' }}>
        <WeightBar used={used} limit={limit} />
      </div>

      {/* Items */}
      <div style={{ padding: '0 12px 12px', flex: 1, overflowY: 'auto', maxHeight: 520 }}>
        {items.length > 0 ? (
          items.map((item, idx) => (
            <div
              key={item.item_id || idx}
              style={{ animation: 'fadeUp 0.3s ease both', animationDelay: `${idx * 25}ms`, opacity: 0 }}
            >
              <ItemCard
                item={item}
                included={true}
                onToggle={onToggle}
                checklistMode={checklistMode}
                isPacked={packedSet?.has(item.item_id)}
                onPackToggle={onPackToggle}
              />
            </div>
          ))
        ) : (
          <div style={{ padding: '30px 10px', textAlign: 'center', color: 'var(--text-3)', fontSize: '0.85rem' }}>
            No items packed here
          </div>
        )}
      </div>
    </div>
  );
}
