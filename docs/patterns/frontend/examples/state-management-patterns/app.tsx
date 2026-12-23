import React, { useState, createContext, useContext, useSyncExternalStore } from 'react';

// ── Problem: Lifting State Causes Cascading Re-renders ──
// When filters state lives in a parent, ALL children re-render
// on every filter change, even if they don't use that state.

interface FilterContextType {
  selectedTags: string[];
  sortOrder: 'asc' | 'desc';
  addTag: (tag: string) => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error('useFilters must be inside FilterProvider');
  return ctx;
}

// Component that needs sortOrder only
let CatalogRenderCount = 0;
function CatalogHeader() {
  const { sortOrder, setSortOrder } = useFilters();
  CatalogRenderCount++;
  
  return (
    <div style={panelStyle}>
      <p style={labelStyle}>CatalogHeader · renders: {CatalogRenderCount}</p>
      <button 
        onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
        style={buttonStyle}
      >
        Sort: {sortOrder}
      </button>
    </div>
  );
}

// Component that needs selectedTags only
let TagListRenderCount = 0;
function TagList() {
  const { selectedTags, addTag } = useFilters();
  TagListRenderCount++;
  
  const allTags = ['React', 'Architecture', 'Performance'];
  
  return (
    <div style={panelStyle}>
      <p style={labelStyle}>TagList · renders: {TagListRenderCount}</p>
      <div style={{ marginBottom: '8px' }}>
        Selected: {selectedTags.join(', ') || 'none'}
      </div>
      {allTags.map(tag => (
        <button
          key={tag}
          onClick={() => addTag(tag)}
          style={{
            ...buttonStyle,
            background: selectedTags.includes(tag) ? '#d4b15e' : '#5a4f33'
          }}
        >
          {tag}
        </button>
      ))}
    </div>
  );
}

// ── Solution: Fine-grained Subscriptions (Zustand Pattern) ──
// Use a simple store with selective subscriptions.
// Only CatalogHeader re-renders when sortOrder changes;
// only TagList re-renders when selectedTags changes.

type Store = {
  selectedTags: string[];
  sortOrder: 'asc' | 'desc';
  addTag: (tag: string) => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
};

type FilterData = Pick<Store, 'selectedTags' | 'sortOrder'>;

// Minimal Zustand-like store: immutable snapshots, replaced on every write
class SimpleStore {
  private state: FilterData = { selectedTags: [], sortOrder: 'asc' };
  private listeners = new Set<() => void>();

  subscribe = (cb: () => void) => {
    this.listeners.add(cb);
    return () => { this.listeners.delete(cb); };
  };

  getState = (): FilterData => this.state;

  setState(patch: Partial<FilterData>) {
    this.state = { ...this.state, ...patch }; // new snapshot; untouched slices keep their reference
    this.listeners.forEach(cb => cb());
  }
}

const store = new SimpleStore();

// useSyncExternalStore subscribes before paint and never tears under concurrent
// rendering. The component re-renders only when its selected slice changes
// identity — which is why the store never mutates a slice in place.
function useStoreSlice<K extends keyof FilterData>(key: K): FilterData[K] {
  return useSyncExternalStore(store.subscribe, () => store.getState()[key]);
}

let CatalogHeaderStoreRenderCount = 0;
function CatalogHeaderStore() {
  const sortOrder = useStoreSlice('sortOrder');
  CatalogHeaderStoreRenderCount++;
  
  return (
    <div style={panelStyle}>
      <p style={labelStyle}>
        CatalogHeader (Store) · renders: {CatalogHeaderStoreRenderCount}
      </p>
      <button 
        onClick={() =>
          store.setState({ sortOrder: sortOrder === 'asc' ? 'desc' : 'asc' })
        }
        style={buttonStyle}
      >
        Sort: {sortOrder}
      </button>
    </div>
  );
}

let TagListStoreRenderCount = 0;
function TagListStore() {
  const selectedTags = useStoreSlice('selectedTags');
  TagListStoreRenderCount++;
  
  const allTags = ['React', 'Architecture', 'Performance'];
  
  return (
    <div style={panelStyle}>
      <p style={labelStyle}>
        TagList (Store) · renders: {TagListStoreRenderCount}
      </p>
      <div style={{ marginBottom: '8px' }}>
        Selected: {selectedTags.join(', ') || 'none'}
      </div>
      {allTags.map(tag => (
        <button
          key={tag}
          onClick={() => {
            const current = store.getState().selectedTags;
            store.setState({
              selectedTags: current.includes(tag)
                ? current.filter(t => t !== tag)
                : [...current, tag],
            });
          }}
          style={{
            ...buttonStyle,
            background: selectedTags.includes(tag) ? '#d4b15e' : '#5a4f33'
          }}
        >
          {tag}
        </button>
      ))}
    </div>
  );
}

// Toggle between implementations to observe the difference
const USE_STORE = true;

export default function App() {
  const [ctxFilters, setCtxFilters] = useState<FilterContextType>({
    selectedTags: [],
    sortOrder: 'asc',
    addTag: (tag) => {
      setCtxFilters(f => ({
        ...f,
        selectedTags: f.selectedTags.includes(tag)
          ? f.selectedTags.filter(t => t !== tag)
          : [...f.selectedTags, tag]
      }));
    },
    setSortOrder: (order) => {
      setCtxFilters(f => ({ ...f, sortOrder: order }));
    }
  });
  
  return (
    <div style={appStyle}>
      <div style={{ marginBottom: '24px' }}>
        <p style={labelStyle}>Strategy: {USE_STORE ? 'Fine-grained Store' : 'Lifted Context'}</p>
        <p style={descriptionStyle}>
          Edit the `const USE_STORE = ...` line to toggle strategies.
          Count re-renders as you interact: Context causes cascading re-renders,
          while Store subscriptions only re-render subscribed components.
        </p>
      </div>
      
      {USE_STORE ? (
        <>
          <CatalogHeaderStore />
          <TagListStore />
        </>
      ) : (
        <FilterContext.Provider value={ctxFilters}>
          <CatalogHeader />
          <TagList />
        </FilterContext.Provider>
      )}
    </div>
  );
}

const appStyle: React.CSSProperties = {
  background: '#0a0e1a',
  color: '#e8dcb8',
  padding: '20px',
  minHeight: '100vh',
  fontFamily: 'system-ui, sans-serif',
};

const panelStyle: React.CSSProperties = {
  background: 'rgba(20,25,40,0.78)',
  border: '0.5px solid rgba(212,177,94,0.35)',
  borderRadius: 0,
  padding: '16px',
  marginBottom: '16px',
};

const labelStyle: React.CSSProperties = {
  fontFamily: "'JetBrains Mono', monospace",
  fontSize: '12px',
  letterSpacing: '1px',
  textTransform: 'uppercase',
  color: '#a39570',
  margin: '0 0 8px 0',
  fontWeight: 600,
};

const descriptionStyle: React.CSSProperties = {
  fontSize: '14px',
  color: '#a39570',
  margin: '0 0 16px 0',
  lineHeight: '1.5',
};

const buttonStyle: React.CSSProperties = {
  background: '#5a4f33',
  color: '#e8dcb8',
  border: '0.5px solid rgba(212,177,94,0.35)',
  borderRadius: 0,
  padding: '8px 12px',
  marginRight: '8px',
  marginBottom: '8px',
  fontSize: '12px',
  cursor: 'pointer',
  fontFamily: "'JetBrains Mono', monospace",
};