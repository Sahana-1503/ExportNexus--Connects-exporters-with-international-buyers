
import { useState, useEffect, useCallback, useRef } from "react";
import {
  LayoutDashboard, Users, Search, Mail, ShieldCheck,
  BrainCircuit, ChartNoAxesCombined, Settings, Bell,
  ChevronDown, ArrowUpRight, Globe2, Send, Menu, X,
  RefreshCw, FileUp, Save, MapPin, Building2, Filter,
  PlusCircle, Sparkles, CheckCircle2, AlertCircle,
  LoaderCircle, Trash2, Eye
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

import "./App.css";

import {
  getDashboardStats,
  getBuyers,
  createBuyer,
  importBuyersCsv,
  validateAllBuyerEmails,
  classifyBuyer,
  classifyAllBuyers,
  createCampaignDrafts,
  getCampaigns,
  deleteCampaign,
  getReports
} from "./services/api";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Buyer Discovery", icon: Search },
  { label: "Buyer Database", icon: Users },
  { label: "Email Validation", icon: ShieldCheck },
  { label: "AI Classification", icon: BrainCircuit },
  { label: "Email Campaigns", icon: Mail },
  { label: "Reports", icon: ChartNoAxesCombined }
];

const chartData = [
  { month: "Jan", buyers: 0 }, { month: "Feb", buyers: 0 },
  { month: "Mar", buyers: 0 }, { month: "Apr", buyers: 0 },
  { month: "May", buyers: 0 }, { month: "Jun", buyers: 0 },
  { month: "Jul", buyers: 0 }, { month: "Aug", buyers: 0 },
  { month: "Sep", buyers: 0 }, { month: "Oct", buyers: 0 },
  { month: "Nov", buyers: 0 }, { month: "Dec", buyers: 0 }
];

const emptyForm = {
  company_name: "",
  contact_name: "",
  email: "",
  phone: "",
  website: "",
  country: "USA",
  state: "",
  city: "",
  source: "Manual Entry",
  buyer_type: "",
  notes: ""
};

const REPORT_COLORS = [
  "#3478f6", "#20b486", "#8b5cf6",
  "#f59e0b", "#ec4899", "#06b6d4"
];

function getInitials(name = "") {
  return name.split(" ").filter(Boolean).slice(0, 2)
    .map((part) => part[0].toUpperCase()).join("");
}

function getLocation(buyer) {
  return [buyer.city, buyer.state, buyer.country]
    .filter(Boolean).join(", ") || "Location not provided";
}

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [stats, setStats] = useState(null);
  const [buyers, setBuyers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [buyerError, setBuyerError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({
    country: "", state: "", city: ""
  });

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");

  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState("");

  const [validating, setValidating] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const [validationError, setValidationError] = useState("");

  const [classifyingAll, setClassifyingAll] = useState(false);
  const [classifyingBuyerId, setClassifyingBuyerId] = useState(null);
  const [classificationMessage, setClassificationMessage] = useState("");
  const [classificationError, setClassificationError] = useState("");
  const [classificationResults, setClassificationResults] = useState([]);
  const [classificationFailures, setClassificationFailures] = useState([]);

  const [campaigns, setCampaigns] = useState([]);
  const [selectedBuyerIds, setSelectedBuyerIds] = useState([]);
  const [campaignSubject, setCampaignSubject] = useState("");
  const [campaignMessage, setCampaignMessage] = useState("");
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  const [campaignSaving, setCampaignSaving] = useState(false);
  const [campaignError, setCampaignError] = useState("");
  const [campaignSuccess, setCampaignSuccess] = useState("");

  const [reports, setReports] = useState(null);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");

  const fileInputRef = useRef(null);

  const loadStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      setStats(await getDashboardStats());
      setApiError("");
    } catch (error) {
      console.error(error);
      setApiError("Unable to load dashboard statistics. Check the backend.");
    } finally {
      setStatsLoading(false);
    }
  }, []);

  const loadBuyers = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getBuyers({
        search: searchTerm,
        ...filters
      });
      setBuyers(Array.isArray(data) ? data : []);
      setBuyerError("");
    } catch (error) {
      console.error(error);
      setBuyerError("Unable to load buyer records. Check the backend.");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filters]);

  const loadCampaigns = useCallback(async () => {
    try {
      setCampaignsLoading(true);
      setCampaignError("");
      const data = await getCampaigns();
      setCampaigns(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
      const detail = error.response?.data?.detail;
      setCampaignError(
        typeof detail === "string"
          ? detail
          : "Unable to load campaign history. Check the backend."
      );
    } finally {
      setCampaignsLoading(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    try {
      setReportsLoading(true);
      setReportsError("");
      const data = await getReports();
      setReports(data);
    } catch (error) {
      console.error("Reports loading error:", error);
      const detail = error.response?.data?.detail;
      setReportsError(
        typeof detail === "string"
          ? detail
          : "Unable to load reports. Please check the backend."
      );
    } finally {
      setReportsLoading(false);
    }
  }, []);

  const refreshAll = async () => {
    await Promise.all([loadStats(), loadBuyers()]);
  };

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    const timer = setTimeout(loadBuyers, 300);
    return () => clearTimeout(timer);
  }, [loadBuyers]);

  useEffect(() => {
    if (activePage === "Email Campaigns") loadCampaigns();
  }, [activePage, loadCampaigns]);

  useEffect(() => {
    if (activePage === "Reports") loadReports();
  }, [activePage, loadReports]);

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleCreateBuyer = async (event) => {
    event.preventDefault();
    setFormMessage("");
    setFormError("");

    if (!form.company_name.trim()) {
      setFormError("Company name is required.");
      return;
    }

    try {
      setSaving(true);
      await createBuyer({
        ...form,
        company_name: form.company_name.trim(),
        email: form.email.trim() || null,
        contact_name: form.contact_name.trim() || null,
        phone: form.phone.trim() || null,
        website: form.website.trim() || null,
        state: form.state.trim() || null,
        city: form.city.trim() || null,
        buyer_type: form.buyer_type || null,
        notes: form.notes.trim() || null
      });

      setForm(emptyForm);
      setFormMessage("Buyer lead saved successfully to PostgreSQL.");
      await refreshAll();
    } catch (error) {
      console.error(error);
      const detail = error.response?.data?.detail;
      setFormError(
        typeof detail === "string"
          ? detail
          : "Could not save this buyer. Check the required fields and backend."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCsvUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportMessage("");
    setImportError("");

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setImportError("Please select a CSV file.");
      event.target.value = "";
      return;
    }

    try {
      setImporting(true);
      const result = await importBuyersCsv(file);
      setImportMessage(
        `Import completed: ${result.imported} imported, ${result.skipped} skipped, ${result.invalid} invalid.`
      );
      await refreshAll();
    } catch (error) {
      const detail = error.response?.data?.detail;
      setImportError(
        typeof detail === "string" ? detail : "CSV import failed."
      );
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  };

  const handleValidate = async () => {
    setValidationMessage("");
    setValidationError("");

    try {
      setValidating(true);
      const result = await validateAllBuyerEmails();
      setValidationMessage(
        `Validation completed: ${result.valid} valid, ${result.invalid} invalid, ${result.domain_invalid} domain invalid, ${result.check_failed} checks failed, ${result.not_provided} not provided.`
      );
      await refreshAll();
    } catch (error) {
      const detail = error.response?.data?.detail;
      setValidationError(
        typeof detail === "string" ? detail : "Email validation failed."
      );
    } finally {
      setValidating(false);
    }
  };

  const handleClassifyBuyer = async (buyerId) => {
    setClassificationMessage("");
    setClassificationError("");
    setClassificationResults([]);
    setClassificationFailures([]);

    try {
      setClassifyingBuyerId(buyerId);
      const result = await classifyBuyer(buyerId);
      setClassificationResults([result]);
      setClassificationMessage(
        `${result.company_name} was successfully classified by Gemini.`
      );
      await refreshAll();
    } catch (error) {
      console.error(error);
      const detail = error.response?.data?.detail;
      setClassificationError(
        typeof detail === "string"
          ? detail
          : "Classification failed. Check the backend and Gemini API configuration."
      );
    } finally {
      setClassifyingBuyerId(null);
    }
  };

  const handleClassifyAll = async () => {
    setClassificationMessage("");
    setClassificationError("");
    setClassificationResults([]);
    setClassificationFailures([]);

    try {
      setClassifyingAll(true);
      const result = await classifyAllBuyers({
        force: false,
        limit: 100
      });

      setClassificationResults(result.results || []);
      setClassificationFailures(result.errors || []);
      setClassificationMessage(
        `Classification completed: ${result.classified} classified, ${result.failed} failed, out of ${result.total_selected} selected.`
      );
      await refreshAll();
    } catch (error) {
      console.error(error);
      const detail = error.response?.data?.detail;
      setClassificationError(
        typeof detail === "string"
          ? detail
          : "Unable to classify buyers. Check the backend."
      );
    } finally {
      setClassifyingAll(false);
    }
  };

  const handleRecipientToggle = (buyerId, checked) => {
    setSelectedBuyerIds((previous) => {
      if (checked) return [...new Set([...previous, buyerId])];
      return previous.filter((id) => id !== buyerId);
    });
  };

  const eligibleBuyers = buyers.filter(
    (buyer) => buyer.email && buyer.email.trim()
  );

  const handleSelectAllRecipients = (checked) => {
    setSelectedBuyerIds(
      checked ? eligibleBuyers.map((buyer) => buyer.id) : []
    );
  };

  const handleCreateCampaign = async (event) => {
    event.preventDefault();
    setCampaignError("");
    setCampaignSuccess("");

    if (!selectedBuyerIds.length) {
      setCampaignError("Select at least one buyer with an email address.");
      return;
    }
    if (!campaignSubject.trim()) {
      setCampaignError("Enter an email subject.");
      return;
    }
    if (!campaignMessage.trim()) {
      setCampaignError("Enter your email message.");
      return;
    }

    try {
      setCampaignSaving(true);
      const result = await createCampaignDrafts({
        buyer_ids: selectedBuyerIds,
        subject: campaignSubject.trim(),
        message: campaignMessage.trim()
      });

      setCampaignSuccess(
        `${result.total_recipients} campaign draft(s) created successfully.`
      );
      setSelectedBuyerIds([]);
      setCampaignSubject("");
      setCampaignMessage("");
      await loadCampaigns();
      await loadStats();
    } catch (error) {
      console.error(error);
      const detail = error.response?.data?.detail;
      setCampaignError(
        typeof detail === "string"
          ? detail
          : "Could not create campaign drafts. Check the backend."
      );
    } finally {
      setCampaignSaving(false);
    }
  };

  const handleDeleteCampaign = async (campaignId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this campaign draft?"
    );
    if (!confirmed) return;

    setCampaignError("");
    setCampaignSuccess("");

    try {
      await deleteCampaign(campaignId);
      setCampaignSuccess("Campaign draft deleted successfully.");
      await loadCampaigns();
      await loadStats();
    } catch (error) {
      console.error(error);
      const detail = error.response?.data?.detail;
      setCampaignError(
        typeof detail === "string"
          ? detail
          : "Unable to delete this campaign draft."
      );
    }
  };

  const changePage = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
    setFormMessage("");
    setFormError("");
  };

  const unclassifiedCount = buyers.filter(
    (buyer) => !buyer.is_classified
  ).length;

  const classifiedCount = buyers.filter(
    (buyer) => buyer.is_classified
  ).length;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Globe2 size={23} /></div>
          <div>
            <h2>ExportIQ</h2>
            <span>BUYER INTELLIGENCE</span>
          </div>
          <button className="mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation">
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.label}
                className={`nav-item ${activePage === item.label ? "active" : ""}`}
                onClick={() => changePage(item.label)}>
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => changePage("Settings")}>
            <Settings size={19} />
            <span>Settings</span>
          </button>
          <div className="profile">
            <div className="avatar">SA</div>
            <div className="profile-info">
              <strong>Admin User</strong>
              <span>Administrator</span>
            </div>
            <ChevronDown size={16} />
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <button className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation" />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation">
              <Menu size={22} />
            </button>
            <div>
              <p className="breadcrumb">Workspace / {activePage}</p>
              <h1>{activePage}</h1>
            </div>
          </div>
          <div className="topbar-right">
            <span className="date-label">International Trade Platform</span>
            <button className="notification-button" aria-label="Notifications">
              <Bell size={19} /><span />
            </button>
            <div className="top-avatar">SA</div>
          </div>
        </header>

        <div className="page-content">
          {apiError && <p className="error-message">{apiError}</p>}
          {buyerError && <p className="error-message">{buyerError}</p>}

          {activePage === "Overview" && (
            <>
              <section className="welcome-section">
                <div>
                  <h2>Welcome back, Admin 👋</h2>
                  <p>Here's what's happening with your international buyer discovery.</p>
                </div>
                <button className="primary-button"
                  onClick={() => changePage("Buyer Database")}>
                  <Users size={17} /> View Buyer Database
                </button>
              </section>

              <section className="metrics-grid">
                <MetricCard icon={<Users size={20} />}
                  label="Total Buyers"
                  value={statsLoading ? "..." : stats?.total_buyers ?? 0}
                  note="Database records" color="blue" />
                <MetricCard icon={<ShieldCheck size={20} />}
                  label="Valid Emails"
                  value={statsLoading ? "..." : stats?.verified_emails ?? 0}
                  note="Syntax and DNS checks passed" color="green" />
                <MetricCard icon={<BrainCircuit size={20} />}
                  label="AI Classified"
                  value={statsLoading ? "..." : stats?.ai_classified ?? 0}
                  note="Classified records" color="purple" />
                <MetricCard icon={<Send size={20} />}
                  label="Emails Sent"
                  value={statsLoading ? "..." : stats?.emails_sent ?? 0}
                  note="Campaign records" color="orange" />
              </section>

              <section className="analytics-grid">
                <div className="panel chart-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Buyer Acquisition</h3>
                      <p>Live acquisition analytics will appear as records are added.</p>
                    </div>
                  </div>
                  <div className="chart-legend">
                    <span className="legend-dot" /> Buyers discovered
                  </div>
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient id="buyerGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3478f6" stopOpacity={0.22} />
                            <stop offset="100%" stopColor="#3478f6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                        <XAxis dataKey="month" axisLine={false} tickLine={false}
                          tick={{ fill: "#929bad", fontSize: 12 }} />
                        <YAxis axisLine={false} tickLine={false}
                          tick={{ fill: "#929bad", fontSize: 12 }} />
                        <Tooltip />
                        <Area type="monotone" dataKey="buyers"
                          stroke="#3478f6" strokeWidth={2.5}
                          fill="url(#buyerGradient)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="panel source-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Discovery Sources</h3>
                      <p>Source breakdown from saved records</p>
                    </div>
                  </div>
                  <div className="source-list">
                    {["Google Search", "Business Directories", "Trade Directories",
                      "Manual Entry", "Manual Imports"].map((source) => {
                      const count = buyers.filter(
                        (buyer) => buyer.source === source
                      ).length;
                      const percent = buyers.length
                        ? Math.round(count / buyers.length * 100) : 0;
                      return (
                        <SourceItem key={source} name={source}
                          value={`${percent}%`} width={`${percent}%`} />
                      );
                    })}
                  </div>
                  <div className="source-footer">
                    <Globe2 size={18} />
                    <span>Target market</span>
                    <strong>United States</strong>
                  </div>
                </div>
              </section>
              <BuyerTable buyers={buyers.slice(0, 8)} loading={loading} />
            </>
          )}

          {activePage === "Buyer Discovery" && (
            <section className="panel discovery-panel">
              <div className="page-intro">
                <div className="section-icon"><Search size={22} /></div>
                <div>
                  <h2>Buyer Discovery Workspace</h2>
                  <p>Add and organize potential international buyers. External source integrations can be connected separately.</p>
                </div>
              </div>

              <div className="discovery-notice">
                <Globe2 size={18} />
                <span>Currently using manual lead entry. Do not treat sample records as verified companies. Connect an approved data provider to enable automated external discovery.</span>
              </div>

              <form onSubmit={handleCreateBuyer}>
                <h3 className="form-section-title">
                  <Building2 size={17} /> Company information
                </h3>
                <div className="form-grid">
                  <FormField label="Company name *">
                    <input name="company_name" value={form.company_name}
                      onChange={updateForm} placeholder="e.g. Singing Bowl Imports LLC" required />
                  </FormField>
                  <FormField label="Contact person">
                    <input name="contact_name" value={form.contact_name}
                      onChange={updateForm} placeholder="Contact full name" />
                  </FormField>
                  <FormField label="Email address">
                    <input name="email" type="email" value={form.email}
                      onChange={updateForm} placeholder="buyer@company.com" />
                  </FormField>
                  <FormField label="Phone number">
                    <input name="phone" value={form.phone}
                      onChange={updateForm} placeholder="+1 ..." />
                  </FormField>
                  <FormField label="Company website">
                    <input name="website" value={form.website}
                      onChange={updateForm} placeholder="https://company.com" />
                  </FormField>
                  <FormField label="Buyer category">
                    <select name="buyer_type" value={form.buyer_type} onChange={updateForm}>
                      <option value="">Select category</option>
                      <option value="Importer">Importer</option>
                      <option value="Wholesaler">Wholesaler</option>
                      <option value="Retailer">Retailer</option>
                      <option value="Distributor">Distributor</option>
                      <option value="Individual">Individual</option>
                      <option value="Other">Other</option>
                    </select>
                  </FormField>
                </div>

                <h3 className="form-section-title location-title">
                  <MapPin size={17} /> Location and source
                </h3>
                <div className="form-grid">
                  <FormField label="Country">
                    <input name="country" value={form.country} onChange={updateForm} placeholder="Country" />
                  </FormField>
                  <FormField label="State / Province">
                    <input name="state" value={form.state} onChange={updateForm} placeholder="State" />
                  </FormField>
                  <FormField label="City">
                    <input name="city" value={form.city} onChange={updateForm} placeholder="City" />
                  </FormField>
                  <FormField label="Lead source">
                    <select name="source" value={form.source} onChange={updateForm}>
                      <option>Manual Entry</option>
                      <option>Google Search</option>
                      <option>Business Directories</option>
                      <option>Trade Directories</option>
                      <option>Company Website</option>
                      <option>Trade Show</option>
                      <option>Referral</option>
                      <option>Manual Imports</option>
                    </select>
                  </FormField>
                </div>

                <FormField label="Notes">
                  <textarea name="notes" rows="3" value={form.notes}
                    onChange={updateForm}
                    placeholder="Add buyer details, product interest or research notes..." />
                </FormField>

                {formMessage && <p className="success-message" role="status">{formMessage}</p>}
                {formError && <p className="error-message" role="alert">{formError}</p>}

                <div className="form-actions">
                  <button type="button" className="secondary-button"
                    onClick={() => {
                      setForm(emptyForm);
                      setFormMessage("");
                      setFormError("");
                    }}>
                    Clear form
                  </button>
                  <button type="submit" className="primary-button" disabled={saving}>
                    <Save size={16} />
                    {saving ? "Saving buyer..." : "Save buyer to database"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {activePage === "Buyer Database" && (
            <>
              <section className="welcome-section">
                <div>
                  <h2>Buyer Database</h2>
                  <p>Search and filter buyer records saved in PostgreSQL.</p>
                </div>
                <button className="primary-button"
                  onClick={() => changePage("Buyer Discovery")}>
                  <PlusCircle size={17} /> Add buyer
                </button>
              </section>
              <FilterBar filters={filters} setFilters={setFilters} />
              <BuyerTable buyers={buyers} loading={loading} />
            </>
          )}

          {activePage === "Email Validation" && (
            <section className="panel feature-panel">
              <div className="page-intro">
                <div className="section-icon"><ShieldCheck size={22} /></div>
                <div>
                  <h2>Email Validation</h2>
                  <p>Run syntax and domain mail DNS checks for email addresses in your buyer database.</p>
                </div>
              </div>
              <p className="discovery-notice">
                A successful syntax and DNS check does not prove that a specific mailbox exists or can receive messages.
              </p>
              <div className="feature-stat">
                <strong>{buyers.length}</strong>
                <span>Buyer records currently loaded</span>
              </div>
              <button className="primary-button"
                onClick={handleValidate}
                disabled={validating || buyers.length === 0}>
                <ShieldCheck size={17} />
                {validating ? "Validating..." : "Validate all buyer emails"}
              </button>
              {validationMessage && <p className="success-message">{validationMessage}</p>}
              {validationError && <p className="error-message">{validationError}</p>}
              <BuyerTable buyers={buyers} loading={loading} />
            </section>
          )}

          {activePage === "AI Classification" && (
            <section className="panel feature-panel">
              <div className="page-intro">
                <div className="section-icon"><BrainCircuit size={22} /></div>
                <div>
                  <h2>AI Buyer Classification</h2>
                  <p>Use Gemini AI to identify buyer entity types and business categories from the available lead information.</p>
                </div>
              </div>

              <div className="discovery-notice">
                <Sparkles size={18} />
                <span>Gemini AI classification is connected. Results are based on available information and should be reviewed before making business decisions.</span>
              </div>

              <div className="metrics-grid classification-metrics">
                <MetricCard icon={<Users size={20} />} label="Total Buyers"
                  value={loading ? "..." : buyers.length}
                  note="Currently loaded records" color="blue" />
                <MetricCard icon={<CheckCircle2 size={20} />} label="Classified"
                  value={loading ? "..." : classifiedCount}
                  note="AI classification completed" color="green" />
                <MetricCard icon={<BrainCircuit size={20} />} label="Pending"
                  value={loading ? "..." : unclassifiedCount}
                  note="Awaiting AI classification" color="purple" />
              </div>

              <div className="form-actions classification-actions">
                <button className="primary-button"
                  onClick={handleClassifyAll}
                  disabled={classifyingAll || classifyingBuyerId !== null || loading || unclassifiedCount === 0}>
                  {classifyingAll
                    ? <LoaderCircle size={17} className="spin-icon" />
                    : <Sparkles size={17} />}
                  {classifyingAll
                    ? "Classifying buyers..."
                    : `Classify all pending buyers (${unclassifiedCount})`}
                </button>
                <button className="secondary-button"
                  onClick={refreshAll}
                  disabled={classifyingAll || classifyingBuyerId !== null}>
                  <RefreshCw size={16} /> Refresh records
                </button>
              </div>

              {classificationMessage && <p className="success-message" role="status">{classificationMessage}</p>}
              {classificationError && <p className="error-message" role="alert">{classificationError}</p>}

              {classificationFailures.length > 0 && (
                <div className="discovery-notice">
                  <AlertCircle size={18} />
                  <div>
                    <strong>Some classifications failed.</strong>
                    {classificationFailures.map((failure) => (
                      <p key={failure.buyer_id}>
                        {failure.company_name} (ID: {failure.buyer_id}): {failure.error}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {classificationResults.length > 0 && (
                <div className="classification-results">
                  <div className="panel-heading">
                    <div>
                      <h3>Latest AI Classification Results</h3>
                      <p>Results returned by Gemini for this operation.</p>
                    </div>
                  </div>
                  {classificationResults.map((result) => (
                    <div className="classification-result-card" key={result.buyer_id}>
                      <div className="classification-result-heading">
                        <div>
                          <strong>{result.company_name}</strong>
                          <span>Buyer ID: {result.buyer_id}</span>
                        </div>
                        <span className="status verified">{result.status}</span>
                      </div>
                      <div className="classification-result-details">
                        <div><span>Entity type</span><strong>{result.entity_type}</strong></div>
                        <div><span>Buyer category</span><strong>{result.buyer_type}</strong></div>
                        <div><span>AI confidence</span><strong>{Math.round(result.confidence * 100)}%</strong></div>
                      </div>
                      <div className="classification-reasoning">
                        <strong>Gemini reasoning</strong>
                        <p>{result.reasoning}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="panel-heading classification-table-heading">
                <div>
                  <h3>Buyer Classification Records</h3>
                  <p>{buyers.length} buyer record(s). Classify individual buyers or process all pending records.</p>
                </div>
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>COMPANY</th><th>ENTITY TYPE</th>
                      <th>BUYER CATEGORY</th><th>STATUS</th><th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr><td colSpan="5" className="empty-state">Loading buyer records...</td></tr>
                    ) : buyers.length ? buyers.map((buyer) => (
                      <tr key={buyer.id}>
                        <td>
                          <div className="company-cell">
                            <div className="company-avatar">{getInitials(buyer.company_name)}</div>
                            <strong>{buyer.company_name}</strong>
                          </div>
                        </td>
                        <td>{buyer.entity_type || "Not classified"}</td>
                        <td><span className="type-tag">{buyer.buyer_type || "Not classified"}</span></td>
                        <td>
                          <span className={`status ${buyer.is_classified ? "verified" : "pending"}`}>
                            {buyer.is_classified ? "Classified" : "Pending"}
                          </span>
                        </td>
                        <td>
                          <button className="secondary-button"
                            disabled={classifyingAll || classifyingBuyerId !== null}
                            onClick={() => handleClassifyBuyer(buyer.id)}>
                            {classifyingBuyerId === buyer.id
                              ? <><LoaderCircle size={15} className="spin-icon" /> Working...</>
                              : <><BrainCircuit size={15} />{buyer.is_classified ? "Reclassify" : "Classify"}</>}
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr><td colSpan="5" className="empty-state">No buyer records found. Add buyers before classification.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activePage === "Email Campaigns" && (
            <section className="panel feature-panel campaign-workspace">
              <div className="page-intro">
                <div className="section-icon"><Mail size={22} /></div>
                <div>
                  <h2>Email Campaign Management</h2>
                  <p>Prepare personalized outreach drafts for buyers and maintain a record of campaign activity.</p>
                </div>
              </div>

              <div className="discovery-notice">
                <AlertCircle size={18} />
                <span>Campaigns are currently saved as drafts. Real email delivery is not enabled. Configure an email provider and sending approval before sending messages.</span>
              </div>

              <div className="metrics-grid classification-metrics">
                <MetricCard icon={<Users size={20} />} label="Available Recipients"
                  value={eligibleBuyers.length} note="Buyers with email addresses" color="blue" />
                <MetricCard icon={<Mail size={20} />} label="Campaign Drafts"
                  value={campaigns.length} note="Saved recipient records" color="purple" />
                <MetricCard icon={<CheckCircle2 size={20} />} label="Selected Recipients"
                  value={selectedBuyerIds.length} note="For the current draft" color="green" />
              </div>

              <form onSubmit={handleCreateCampaign}>
                <div className="panel-heading campaign-section-heading">
                  <div>
                    <h3><Users size={17} /> Select recipients</h3>
                    <p>Choose buyers who have an email address in the database.</p>
                  </div>
                  <button type="button" className="secondary-button"
                    onClick={() => handleSelectAllRecipients(
                      selectedBuyerIds.length !== eligibleBuyers.length
                    )}
                    disabled={eligibleBuyers.length === 0}>
                    {selectedBuyerIds.length === eligibleBuyers.length && eligibleBuyers.length > 0
                      ? "Deselect all" : "Select all"}
                  </button>
                </div>

                <div className="campaign-recipient-list">
                  {loading ? (
                    <p className="empty-state">Loading buyer records...</p>
                  ) : eligibleBuyers.length > 0 ? eligibleBuyers.map((buyer) => (
                    <label className="campaign-recipient" key={buyer.id}>
                      <input type="checkbox"
                        checked={selectedBuyerIds.includes(buyer.id)}
                        onChange={(event) => handleRecipientToggle(buyer.id, event.target.checked)} />
                      <div className="company-avatar">{getInitials(buyer.company_name)}</div>
                      <div className="campaign-recipient-info">
                        <strong>{buyer.company_name}</strong>
                        <span>{buyer.email}</span>
                      </div>
                      <span className="status verified">Available</span>
                    </label>
                  )) : (
                    <div className="empty-state">No buyers with email addresses are available. Add buyer email addresses first.</div>
                  )}
                </div>

                <div className="campaign-composer">
                  <h3><Mail size={17} /> Compose email</h3>
                  <FormField label="Email subject *">
                    <input type="text" value={campaignSubject}
                      onChange={(event) => setCampaignSubject(event.target.value)}
                      placeholder="e.g. Business Partnership Opportunity"
                      maxLength={500} required />
                  </FormField>
                  <FormField label="Email message *">
                    <textarea rows="7" value={campaignMessage}
                      onChange={(event) => setCampaignMessage(event.target.value)}
                      placeholder={"Dear Business Partner,\n\nWe are reaching out to introduce our products and explore a potential business partnership.\n\nPlease let us know if you would be interested in discussing this opportunity.\n\nBest regards,\nExportIQ Team"}
                      required />
                  </FormField>

                  <div className="campaign-preview">
                    <div className="campaign-preview-heading">
                      <Eye size={17} /><strong>Draft preview</strong>
                    </div>
                    <p><strong>Recipients:</strong> {selectedBuyerIds.length} selected</p>
                    <p><strong>Subject:</strong> {campaignSubject || "No subject entered"}</p>
                    <p className="campaign-preview-message">
                      {campaignMessage || "Your email message will appear here."}
                    </p>
                  </div>
                </div>

                {campaignSuccess && <p className="success-message" role="status">{campaignSuccess}</p>}
                {campaignError && <p className="error-message" role="alert">{campaignError}</p>}

                <div className="form-actions">
                  <button type="button" className="secondary-button"
                    onClick={() => {
                      setSelectedBuyerIds([]);
                      setCampaignSubject("");
                      setCampaignMessage("");
                      setCampaignError("");
                      setCampaignSuccess("");
                    }}>
                    Clear draft
                  </button>
                  <button type="submit" className="primary-button"
                    disabled={campaignSaving || selectedBuyerIds.length === 0}>
                    {campaignSaving
                      ? <LoaderCircle size={17} className="spin-icon" />
                      : <Save size={17} />}
                    {campaignSaving ? "Saving drafts..." : "Save campaign drafts"}
                  </button>
                </div>
              </form>

              <div className="campaign-history">
                <div className="panel-heading">
                  <div>
                    <h3><ChartNoAxesCombined size={18} /> Campaign History</h3>
                    <p>Previously saved campaign recipient records.</p>
                  </div>
                  <button className="secondary-button"
                    onClick={loadCampaigns} disabled={campaignsLoading}>
                    <RefreshCw size={15} /> Refresh history
                  </button>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>RECIPIENT</th><th>SUBJECT</th>
                        <th>STATUS</th><th>CREATED</th><th>ACTION</th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaignsLoading ? (
                        <tr><td colSpan="5" className="empty-state">Loading campaign history...</td></tr>
                      ) : campaigns.length > 0 ? campaigns.map((campaign) => (
                        <tr key={campaign.id}>
                          <td>{campaign.recipient_email}</td>
                          <td><strong>{campaign.subject}</strong></td>
                          <td>
                            <span className={`status ${campaign.status === "Sent" ? "verified" : "pending"}`}>
                              {campaign.status}
                            </span>
                          </td>
                          <td>{campaign.created_at
                            ? new Date(campaign.created_at).toLocaleString()
                            : "Not available"}</td>
                          <td>
                            {campaign.status === "Sent" ? (
                              <span className="status verified">Sent</span>
                            ) : (
                              <button type="button"
                                className="secondary-button campaign-delete-button"
                                onClick={() => handleDeleteCampaign(campaign.id)}>
                                <Trash2 size={15} /> Delete draft
                              </button>
                            )}
                          </td>
                        </tr>
                      )) : (
                        <tr><td colSpan="5" className="empty-state">No campaign drafts found. Select recipients and create your first draft.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {activePage === "Reports" && (
            <ReportsPage
              reports={reports}
              loading={reportsLoading}
              error={reportsError}
              onRefresh={loadReports}
            />
          )}

          {activePage === "Settings" && (
            <ComingSoon
              icon={<Settings size={24} />}
              title="Workspace Settings"
              description="Workspace configuration and external integration credentials will be managed here."
            />
          )}

          {activePage !== "Buyer Discovery" && (
            <section className="utility-actions">
              {activePage !== "Overview" && (
                <>
                  <input ref={fileInputRef} type="file"
                    accept=".csv,text/csv" onChange={handleCsvUpload} hidden />
                  <button className="secondary-button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={importing}>
                    <FileUp size={15} />
                    {importing ? "Importing..." : "Import CSV"}
                  </button>
                  <button className="secondary-button" onClick={refreshAll}>
                    <RefreshCw size={15} /> Refresh data
                  </button>
                  {importMessage && <p className="success-message">{importMessage}</p>}
                  {importError && <p className="error-message">{importError}</p>}
                </>
              )}
            </section>
          )}

          {activePage !== "Overview" &&
            activePage !== "Buyer Discovery" &&
            activePage !== "Buyer Database" &&
            activePage !== "Email Validation" && (
              <div className="footer">
                <span>© 2026 ExportIQ. International Buyer Intelligence.</span>
                <span>Built for Global Trade</span>
              </div>
            )}

          {activePage === "Overview" && (
            <div className="footer">
              <span>© 2026 ExportIQ. International Buyer Intelligence.</span>
              <span>Built for Global Trade</span>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function ReportsPage({ reports, loading, error, onRefresh }) {
  const summary = reports?.summary || {};
  const monthly = reports?.monthly_buyers || [];
  const countries = reports?.buyers_by_country || [];
  const sources = reports?.buyers_by_source || [];
  const emailStatuses = reports?.email_status_breakdown || [];
  const classifications = reports?.classification_breakdown || [];
  const campaignStatuses = reports?.campaign_status_breakdown || [];

  const number = (value) => Number(value || 0).toLocaleString();

  const monthlyData = monthly.map((item) => ({
    month: item.month,
    buyers: Number(item.buyers || item.count || 0)
  }));

  const countryData = countries.map((item) => ({
    name: item.country || "Not specified",
    value: Number(item.count || 0)
  }));

  const sourceData = sources.map((item) => ({
    name: item.source || "Not specified",
    count: Number(item.count || 0)
  }));

  const emailData = emailStatuses.map((item) => ({
    name: item.status || "Not specified",
    value: Number(item.count || 0)
  }));

  const classificationData = classifications.map((item) => ({
    name: item.type || item.entity_type || "Not specified",
    count: Number(item.count || 0)
  }));

  const campaignData = campaignStatuses.map((item) => ({
    name: item.status || "Not specified",
    value: Number(item.count || 0)
  }));

  if (loading && !reports) {
    return (
      <section className="panel feature-panel">
        <div className="page-intro">
          <div className="section-icon"><ChartNoAxesCombined size={22} /></div>
          <div>
            <h2>Reports and Analytics</h2>
            <p>Loading analytics from your database...</p>
          </div>
        </div>
        <div className="report-empty">
          <LoaderCircle size={24} className="spin-icon" />
          <span>Loading reports...</span>
        </div>
      </section>
    );
  }

  if (error && !reports) {
    return (
      <section className="panel feature-panel">
        <div className="page-intro">
          <div className="section-icon"><ChartNoAxesCombined size={22} /></div>
          <div>
            <h2>Reports and Analytics</h2>
            <p>Unable to retrieve analytics.</p>
          </div>
        </div>
        <p className="error-message">{error}</p>
        <button className="primary-button" onClick={onRefresh}>
          <RefreshCw size={16} /> Try again
        </button>
      </section>
    );
  }

  return (
    <div className="reports-workspace">
      <section className="welcome-section">
        <div>
          <h2>Reports and Analytics</h2>
          <p>Database-backed insights into buyers, email validation, AI classification and campaign activity.</p>
          {reports?.reporting_year && (
            <span className="report-year">Reporting year: {reports.reporting_year}</span>
          )}
        </div>
        <button className="primary-button" onClick={onRefresh} disabled={loading}>
          {loading
            ? <LoaderCircle size={16} className="spin-icon" />
            : <RefreshCw size={16} />}
          {loading ? "Refreshing..." : "Refresh reports"}
        </button>
      </section>

      {error && <p className="error-message">{error}</p>}

      <section className="metrics-grid">
        <MetricCard icon={<Users size={20} />}
          label="Total Buyers" value={number(summary.total_buyers)}
          note="All saved buyer records" color="blue" />
        <MetricCard icon={<CheckCircle2 size={20} />}
          label="Classified Buyers" value={number(summary.classified_buyers)}
          note="AI classification completed" color="green" />
        <MetricCard icon={<AlertCircle size={20} />}
          label="Unclassified Buyers" value={number(summary.unclassified_buyers)}
          note="Awaiting classification" color="purple" />
        <MetricCard icon={<ShieldCheck size={20} />}
          label="Valid Emails" value={number(summary.valid_emails)}
          note="Passed email checks" color="orange" />
      </section>

      <section className="metrics-grid report-secondary-metrics">
        <MetricCard icon={<Mail size={20} />}
          label="Invalid Emails" value={number(summary.invalid_emails)}
          note="Failed email checks" color="orange" />
        <MetricCard icon={<RefreshCw size={20} />}
          label="Pending Emails" value={number(summary.pending_emails)}
          note="Not yet validated" color="blue" />
        <MetricCard icon={<Mail size={20} />}
          label="Total Campaigns" value={number(summary.total_campaigns)}
          note="Recipient campaign records" color="purple" />
        <MetricCard icon={<Save size={20} />}
          label="Draft Campaigns" value={number(summary.draft_campaigns)}
          note="Saved but not sent" color="green" />
        <MetricCard icon={<Send size={20} />}
          label="Sent Campaigns" value={number(summary.sent_campaigns)}
          note="Successfully sent records" color="blue" />
      </section>

      <section className="reports-grid">
        <ReportChartPanel title="Monthly Buyer Growth"
          description="Buyer records created during the reporting year">
          {monthlyData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="reportBuyerGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3478f6" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#3478f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                <XAxis dataKey="month" axisLine={false} tickLine={false}
                  tick={{ fill: "#929bad", fontSize: 12 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false}
                  tick={{ fill: "#929bad", fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="buyers"
                  stroke="#3478f6" strokeWidth={2.5}
                  fill="url(#reportBuyerGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : <ReportEmpty />}
        </ReportChartPanel>

        <ReportChartPanel title="Buyers by Country"
          description="Distribution of saved buyer locations">
          {countryData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={countryData} dataKey="value" nameKey="name"
                  cx="50%" cy="48%" outerRadius={90}
                  label={({ name, value }) => `${name}: ${value}`}>
                  {countryData.map((entry, index) => (
                    <Cell key={entry.name} fill={REPORT_COLORS[index % REPORT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : <ReportEmpty />}
        </ReportChartPanel>

        <ReportChartPanel title="Buyer Discovery Sources"
          description="Where buyer records originated">
          {sourceData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceData} layout="vertical" margin={{ left: 15, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf0f5" />
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={125}
                  tick={{ fill: "#929bad", fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Buyers" fill="#3478f6" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <ReportEmpty />}
        </ReportChartPanel>

        <ReportChartPanel title="Email Validation Status"
          description="Current email validation outcomes">
          {emailData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={emailData} dataKey="value" nameKey="name"
                  cx="50%" cy="48%" outerRadius={90}
                  label={({ name, value }) => `${name}: ${value}`}>
                  {emailData.map((entry, index) => (
                    <Cell key={entry.name} fill={REPORT_COLORS[index % REPORT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : <ReportEmpty />}
        </ReportChartPanel>

        <ReportChartPanel title="AI Classification Breakdown"
          description="Buyer entity classification results">
          {classificationData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classificationData} margin={{ top: 15, right: 15, bottom: 5, left: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                <XAxis dataKey="name" tick={{ fill: "#929bad", fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Buyers" fill="#8b5cf6" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <ReportEmpty />}
        </ReportChartPanel>

        <ReportChartPanel title="Campaign Status"
          description="Saved campaign recipient records by status">
          {campaignData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={campaignData} dataKey="value" nameKey="name"
                  cx="50%" cy="48%" outerRadius={90}
                  label={({ name, value }) => `${name}: ${value}`}>
                  {campaignData.map((entry, index) => (
                    <Cell key={entry.name} fill={REPORT_COLORS[index % REPORT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : <ReportEmpty />}
        </ReportChartPanel>
      </section>

      <section className="panel report-table-panel">
        <div className="panel-heading">
          <div>
            <h3>Country-wise Buyer Summary</h3>
            <p>Buyer count grouped by country</p>
          </div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr><th>COUNTRY</th><th>BUYER COUNT</th><th>SHARE</th></tr>
            </thead>
            <tbody>
              {countryData.length ? countryData.map((country) => {
                const total = Number(summary.total_buyers || 0);
                const share = total
                  ? ((country.value / total) * 100).toFixed(1)
                  : "0.0";

                return (
                  <tr key={country.name}>
                    <td><strong>{country.name}</strong></td>
                    <td>{number(country.value)}</td>
                    <td>{share}%</td>
                  </tr>
                );
              }) : (
                <tr><td colSpan="3" className="empty-state">No country data available.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="report-disclaimer">
        Reports are calculated from the current database records. Campaign drafts are not sent emails.
        Email validation results do not guarantee that a specific mailbox exists or can receive messages.
      </p>
    </div>
  );
}

function ReportChartPanel({ title, description, children }) {
  return (
    <div className="panel report-chart-panel">
      <div className="panel-heading">
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </div>
      <div className="report-chart-content">
        {children}
      </div>
    </div>
  );
}

function ReportEmpty() {
  return <div className="report-empty">No data available for this chart.</div>;
}

function FormField({ label, children }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function FilterBar({ filters, setFilters }) {
  const update = (event) => {
    setFilters((previous) => ({
      ...previous,
      [event.target.name]: event.target.value
    }));
  };

  return (
    <section className="panel filter-panel">
      <div className="filter-heading">
        <Filter size={17} />
        <strong>Filter buyer records</strong>
      </div>
      <div className="filter-grid">
        <FormField label="Country">
          <input name="country" value={filters.country}
            onChange={update} placeholder="Filter by country" />
        </FormField>
        <FormField label="State">
          <input name="state" value={filters.state}
            onChange={update} placeholder="Filter by state" />
        </FormField>
        <FormField label="City">
          <input name="city" value={filters.city}
            onChange={update} placeholder="Filter by city" />
        </FormField>
      </div>
      <button className="text-button"
        onClick={() => setFilters({ country: "", state: "", city: "" })}>
        Clear filters
      </button>
    </section>
  );
}

function BuyerTable({ buyers, loading }) {
  return (
    <section className="panel buyers-panel">
      <div className="panel-heading buyers-heading">
        <div>
          <h3>Buyer Records</h3>
          <p>{buyers.length} buyer record(s) in this view</p>
        </div>
      </div>
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>COMPANY</th><th>EMAIL ADDRESS</th><th>LOCATION</th>
              <th>BUYER TYPE</th><th>EMAIL STATUS</th><th>SOURCE</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" className="empty-state">Loading buyer records...</td></tr>
            ) : buyers.length ? buyers.map((buyer) => (
              <tr key={buyer.id}>
                <td>
                  <div className="company-cell">
                    <div className="company-avatar">{getInitials(buyer.company_name)}</div>
                    <strong>{buyer.company_name}</strong>
                  </div>
                </td>
                <td>{buyer.email || "Not provided"}</td>
                <td>{getLocation(buyer)}</td>
                <td><span className="type-tag">{buyer.buyer_type || "Unclassified"}</span></td>
                <td>
                  <span className={`status ${buyer.email_status === "Valid" ? "verified" : buyer.email_status === "Pending" ? "pending" : "invalid"}`}>
                    {buyer.email_status || "Pending"}
                  </span>
                </td>
                <td>{buyer.source || "Not provided"}</td>
              </tr>
            )) : (
              <tr><td colSpan="6" className="empty-state">No buyer records found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MetricCard({ icon, label, value, note, color }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <div className={`metric-icon ${color}`}>{icon}</div>
        <span className="metric-change positive"><ArrowUpRight size={15} /> Live</span>
      </div>
      <p className="metric-label">{label}</p>
      <h2>{value}</h2>
      <p className="metric-note">{note}</p>
    </div>
  );
}

function SourceItem({ name, value, width }) {
  return (
    <div className="source-item">
      <div className="source-item-heading">
        <span>{name}</span><strong>{value}</strong>
      </div>
      <div className="source-track">
        <div className="source-fill" style={{ width }} />
      </div>
    </div>
  );
}

function ComingSoon({ icon, title, description }) {
  return (
    <section className="panel feature-panel">
      <div className="page-intro">
        <div className="section-icon">{icon}</div>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      <span className="status pending feature-status">Integration pending</span>
    </section>
  );
}

export default App;
