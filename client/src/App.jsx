import { useEffect, useCallback } from "react";

import Header          from "./components/Header";
import Sidebar         from "./components/Sidebar";
import QueryBar        from "./components/QueryBar";
import FilterBar       from "./components/FilterBar";
import DashboardCanvas from "./components/DashboardCanvas";
import { SaveModal, ShareModal } from "./components/Modals";
import { exportAsPNG, exportAsPDF } from "./utils/export";
import { useStreamQuery } from "./hooks/useStreamQuery";
import { loadSampleDataset } from "./utils/csv";
import { useAppStore } from "./store/useAppStore";

const API = "";

export default function App() {
  const {
    theme,
    setTheme,
    dashboard,
    setDashboard,
    chartOrder,
    setChartOrder,
    history,
    setHistory,
    dataset,
    setDataset,
    uploading,
    setUploading,
    datasets,
    setDatasets,
    sidebarTab,
    setSidebarTab,
    savedDashboards,
    setSavedDashboards,
    activeSavedId,
    setActiveSavedId,
    favorites,
    setFavorites,
    showFilters,
    setShowFilters,
    dateRange,
    setDateRange,
    activeFilters,
    setActiveFilters,
    showSaveModal,
    setShowSaveModal,
    saveName,
    setSaveName,
    shareModal,
    setShareModal,
    shareUrl,
    setShareUrl,
    query,
    setQuery,
    chatMessages,
    setChatMessages,
  } = useAppStore();

  // ── Chat display (user-facing conversation log) ───────────────────
  const pushChat = useCallback((msg) => setChatMessages((m) => [...m, msg]), [setChatMessages]);

  // ── Streaming hook ───────────────────────────────────────────────
  const addHistoryEntry = useCallback((entry) => setHistory((h) => [...h, entry]), [setHistory]);

  const handleResult = useCallback((result) => {
    setDashboard(result);
    setChartOrder((result.charts || []).map((c) => c.id));
    setActiveSavedId(null);
    if (result.summary) pushChat({ role: "assistant", text: result.summary });
  }, [pushChat, setActiveSavedId, setChartOrder, setDashboard]);

  const { submit, streaming, streamLen, error, setError, lastQuery, abortRef } = useStreamQuery({
    dataset, history, activeFilters, dateRange,
    onResult:       handleResult,
    onHistoryEntry: addHistoryEntry,
  });

  const handleSubmit = useCallback(() => {
    if (!query.trim()) return;
    pushChat({ role: "user", text: query });
    submit(query);
    setQuery("");
    setShareUrl("");
  }, [pushChat, query, setQuery, setShareUrl, submit]);

  const handleSampleQuery = useCallback((s) => {
    pushChat({ role: "user", text: s });
    submit(s);
    setShareUrl("");
  }, [pushChat, setShareUrl, submit]);

  // ── Side-effects ─────────────────────────────────────────────────
  useEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);
  useEffect(() => { fetchSavedDashboards(); fetchDatasets(); }, []);
  useEffect(() => { localStorage.setItem("insightai_favorites", JSON.stringify(favorites)); }, [favorites]);
  // Push streaming errors into the chat log
  useEffect(() => { if (error) pushChat({ role: "system", text: error }); }, [error]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── API helpers ──────────────────────────────────────────────────
  async function fetchSavedDashboards() {
    try { const r = await fetch(`${API}/api/dashboards`); if (r.ok) setSavedDashboards(await r.json()); } catch {}
  }
  async function fetchDatasets() {
    try { const r = await fetch(`${API}/api/datasets`); if (r.ok) setDatasets(await r.json()); } catch {}
  }

  // ── Sample dataset (no upload / no backend needed) ───────────────
  const handleLoadSample = useCallback(() => {
    const ds = loadSampleDataset();
    setDataset(ds);
    setDashboard(null);
    setChartOrder([]);
    setChatMessages([]);
    pushChat({ role: "system", text: `Loaded "${ds.name}" (${ds.rowCount} rows). Try asking a question about revenue, profit, or regional trends.` });
    setSidebarTab("chat");
  }, [pushChat, setChartOrder, setChatMessages, setDashboard, setDataset, setSidebarTab]);

  // ── File upload ──────────────────────────────────────────────────
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    form.append("name", file.name.replace(/\.csv$/i, ""));
    try {
      const r = await fetch(`${API}/api/upload`, { method: "POST", body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Upload failed");
      setDataset({ id: d.datasetId, name: d.name, schema: d.schema, sampleData: d.sampleData, rowCount: d.rowCount });
      fetchDatasets();
    } catch (err) { setError("Upload error: " + err.message); }
    finally { setUploading(false); e.target.value = ""; }
  };

  // ── Favorites ────────────────────────────────────────────────────
  const togglePin = useCallback((chart) =>
    setFavorites((favs) =>
      favs.find((f) => f.id === chart.id)
        ? favs.filter((f) => f.id !== chart.id)
        : [...favs, chart]
    ), [setFavorites]);

  const retryChart = useCallback((chart) =>
    submit(`Try a different chart type (not ${chart.type}) for: "${chart.title}"`), [submit]);

  // ── Save / load / delete dashboards ──────────────────────────────
  const saveDashboard = async () => {
    if (!saveName.trim() || !dashboard) return;
    try {
      const r = await fetch(`${API}/api/dashboards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: saveName, query: lastQuery, datasetId: dataset?.id, config: { dashboard, chartOrder, theme } }),
      });
      if (r.ok) {
        const saved = await r.json();
        setActiveSavedId(saved.id);
        setShowSaveModal(false); setSaveName(""); fetchSavedDashboards();
      }
    } catch (err) { setError(err.message); }
  };

  const loadDashboard = (saved) => {
    const cfg = saved.config || {};
    if (cfg.dashboard) { setDashboard(cfg.dashboard); setChartOrder((cfg.dashboard.charts || []).map((c) => c.id)); }
    if (cfg.theme) setTheme(cfg.theme);
    setActiveSavedId(saved.id);
  };

  const deleteDashboard = async (id) => {
    await fetch(`${API}/api/dashboards/${id}`, { method: "DELETE" });
    fetchSavedDashboards();
  };

  // ── Share ─────────────────────────────────────────────────────────
  const generateShare = async () => {
    if (!activeSavedId) { setShowSaveModal(true); return; }
    try {
      const r = await fetch(`${API}/api/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dashboardId: activeSavedId }),
      });
      const d = await r.json();
      setShareUrl(d.url);
      setShareModal(true);
    } catch (err) { setError(err.message); }
  };

  // ── Derived ──────────────────────────────────────────────────────
  const activeFilterCount = Object.values(activeFilters).flat().length;
  const hasDateFilter     = !!(dateRange.start || dateRange.end);

  // ── Render ───────────────────────────────────────────────────────
  return (
    <div className="h-screen flex flex-col bg-bg overflow-hidden font-sans text-label">

      <Header
        theme={theme}
        setTheme={setTheme}
        hasDashboard={!!dashboard}
        onExportPng={() => exportAsPNG("dashboard-root", "dashboard")}
        onExportPdf={() => exportAsPDF("dashboard-root", "dashboard")}
        onShare={generateShare}
        onSave={() => setShowSaveModal(true)}
      />

      <div className="flex flex-1 overflow-hidden">

        <Sidebar
          tab={sidebarTab}
          setTab={setSidebarTab}
          savedDashboards={savedDashboards}
          onLoadDashboard={loadDashboard}
          onDeleteDashboard={deleteDashboard}
          favorites={favorites}
          onUnpin={togglePin}
          datasets={datasets}
          activeDatasetId={dataset?.id}
          onSelectDataset={(ds) => setDataset({ id: ds.id, name: ds.name, schema: ds.schema, rowCount: ds.row_count })}
          onLoadSample={handleLoadSample}
          onSampleQuery={handleSampleQuery}
          chatMessages={chatMessages}
          isStreaming={streaming}
        />

        <main className="flex-1 flex flex-col overflow-hidden">

          <QueryBar
            query={query}
            setQuery={setQuery}
            onSubmit={handleSubmit}
            streaming={streaming}
            onAbort={() => abortRef.current?.abort()}
            uploading={uploading}
            onFileUpload={handleFileUpload}
            showFilters={showFilters}
            onToggleFilters={() => setShowFilters((f) => !f)}
            activeFilterCount={activeFilterCount}
            hasDateFilter={hasDateFilter}
            dataset={dataset}
            onClearDataset={() => setDataset(null)}
            historyLength={history.length}
            onClearHistory={() => setHistory([])}
          />

          {showFilters && (
            <FilterBar
              dateRange={dateRange}
              setDateRange={setDateRange}
              schema={dataset?.schema}
              activeFilters={activeFilters}
              setActiveFilters={setActiveFilters}
            />
          )}

          <DashboardCanvas
            streaming={streaming}
            streamLen={streamLen}
            dashboard={dashboard}
            error={error}
            onRetryError={() => submit(lastQuery)}
            chartOrder={chartOrder}
            setChartOrder={setChartOrder}
            favorites={favorites}
            onPin={togglePin}
            onRetry={retryChart}
            hasDataset={!!dataset}
          />
        </main>
      </div>

      <SaveModal
        open={showSaveModal}
        onClose={setShowSaveModal}
        name={saveName}
        setName={setSaveName}
        onSave={saveDashboard}
      />

      <ShareModal
        open={shareModal}
        onClose={setShareModal}
        url={shareUrl}
      />
    </div>
  );
}
