import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useAuth } from "./AuthContext";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import "./App.css";

const API_URL = "http://127.0.0.1:5000/api/expenses";

const CATEGORIES = [
  { value: "food", label: "🍔 Food", color: "#FF6B6B" },
  { value: "travel", label: "✈️ Travel", color: "#4ECDC4" },
  { value: "shopping", label: "🛍️ Shopping", color: "#FFE66D" },
  { value: "bills", label: "💳 Bills", color: "#95E1D3" },
  { value: "entertainment", label: "🎬 Entertainment", color: "#AA96DA" },
  { value: "health", label: "🏥 Health", color: "#FCBAD3" },
  { value: "education", label: "📚 Education", color: "#A8E6CF" },
  { value: "other", label: "📦 Other", color: "#D3D3D3" },
];

const COLORS = [
  "#FF6B6B",
  "#4ECDC4",
  "#FFE66D",
  "#95E1D3",
  "#AA96DA",
  "#FCBAD3",
  "#A8E6CF",
  "#D3D3D3",
];

function Dashboard() {
  const [groupedExpenses, setGroupedExpenses] = useState({});
  const [statistics, setStatistics] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showStats, setShowStats] = useState(true);

  const [form, setForm] = useState({
    title: "",
    amount: "",
    category: "food",
    date: new Date().toISOString().slice(0, 10),
  });

  // Format date for display
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
  };

  // Fetch expenses
  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let url = `${API_URL}/group-by-date?sort=${sortOrder}`;
      if (selectedCategory !== "all") {
        url += `&category=${selectedCategory}`;
      }
      const res = await axios.get(url);
      setGroupedExpenses(res.data || {});
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to load expenses. Please try again.");
      setGroupedExpenses({});
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, sortOrder]);

  // Fetch statistics
  const fetchStatistics = useCallback(async () => {
    try {
      const res = await axios.get(`${API_URL}/statistics`);
      setStatistics(res.data);
    } catch (err) {
      console.error("Statistics error:", err);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
    fetchStatistics();
  }, [fetchExpenses, fetchStatistics]);

  // Filter expenses by search query
  const filteredExpenses = useCallback(() => {
    if (!searchQuery.trim()) return groupedExpenses;

    const filtered = {};
    Object.entries(groupedExpenses).forEach(([date, items]) => {
      const filteredItems = Array.isArray(items)
        ? items.filter((exp) =>
            exp.title.toLowerCase().includes(searchQuery.toLowerCase())
          )
        : [];
      if (filteredItems.length > 0) {
        filtered[date] = filteredItems;
      }
    });
    return filtered;
  }, [groupedExpenses, searchQuery]);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Add / Update expense
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.title.trim() || !form.amount || !form.date) {
      setError("All fields are required");
      return;
    }

    if (Number(form.amount) <= 0) {
      setError("Amount must be greater than 0");
      return;
    }

    const payload = {
      title: form.title.trim(),
      amount: Number(form.amount),
      category: form.category,
      date: form.date,
    };

    setLoading(true);
    try {
      if (editId) {
        await axios.put(`${API_URL}/${editId}`, payload);
        setEditId(null);
      } else {
        await axios.post(API_URL, payload);
      }

      setForm({
        title: "",
        amount: "",
        category: "food",
        date: new Date().toISOString().slice(0, 10),
      });

      await fetchExpenses();
      await fetchStatistics();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save expense");
    } finally {
      setLoading(false);
    }
  };

  // Edit expense
  const handleEdit = (exp) => {
    setEditId(exp._id);
    setForm({
      title: exp.title || "",
      amount: exp.amount || "",
      category: exp.category || "food",
      date: exp.date?.slice(0, 10) || new Date().toISOString().slice(0, 10),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Cancel edit
  const handleCancelEdit = () => {
    setEditId(null);
    setForm({
      title: "",
      amount: "",
      category: "food",
      date: new Date().toISOString().slice(0, 10),
    });
  };

  // Delete expense
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this expense?")) {
      return;
    }

    setLoading(true);
    try {
      await axios.delete(`${API_URL}/${id}`);
      await fetchExpenses();
      await fetchStatistics();
    } catch (err) {
      setError("Failed to delete expense");
    } finally {
      setLoading(false);
    }
  };

  // Prepare chart data
  const categoryChartData = statistics?.categoryTotals
    ? Object.entries(statistics.categoryTotals).map(([name, value]) => ({
        name: CATEGORIES.find((c) => c.value === name)?.label || name,
        value: Number(value),
      }))
    : [];

  const expensesData = filteredExpenses();
  const hasExpenses = Object.keys(expensesData).length > 0;

  const { user, logout } = useAuth();

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>💰 Expense Tracker</h1>
          <p className="subtitle">Track and manage your expenses easily</p>
        </div>
        <div className="user-info">
          <span>Welcome, {user?.name || "User"}!</span>
          <button className="logout-btn" onClick={logout}>
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Statistics Dashboard */}
      {showStats && statistics && (
        <div className="stats-section">
          <div className="stats-header">
            <h2>📊 Statistics</h2>
            <button className="toggle-btn" onClick={() => setShowStats(false)}>
              Hide
            </button>
          </div>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Expenses</div>
              <div className="stat-value">₹{statistics.totalAmount.toFixed(2)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Transactions</div>
              <div className="stat-value">{statistics.totalCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Average per Transaction</div>
              <div className="stat-value">
                ₹
                {statistics.totalCount > 0
                  ? (statistics.totalAmount / statistics.totalCount).toFixed(2)
                  : "0.00"}
              </div>
            </div>
          </div>

          {categoryChartData.length > 0 && (
            <div className="charts-container">
              <div className="chart-box">
                <h3>Expenses by Category</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name}: ${(percent * 100).toFixed(0)}%`
                      }
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {categoryChartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value) => `₹${Number(value).toFixed(2)}`}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {statistics.monthlyTotals.length > 0 && (
                <div className="chart-box">
                  <h3>Monthly Expenses (Last 6 Months)</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={statistics.monthlyTotals}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value) => `₹${Number(value).toFixed(2)}`}
                      />
                      <Legend />
                      <Bar dataKey="amount" fill="#4ECDC4" name="Amount (₹)" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {!showStats && (
        <button className="toggle-btn show-stats-btn" onClick={() => setShowStats(true)}>
          Show Statistics
        </button>
      )}

      {/* Form */}
      <form className="expense-form" onSubmit={handleSubmit}>
        <h2>{editId ? "✏️ Edit Expense" : "➕ Add New Expense"}</h2>
        <div className="form-grid">
          <input
            name="title"
            placeholder="Expense Title"
            value={form.title}
            onChange={handleChange}
            className="form-input"
          />
          <input
            name="amount"
            type="number"
            step="0.01"
            min="0"
            placeholder="Amount"
            value={form.amount}
            onChange={handleChange}
            className="form-input"
          />
          <input
            name="date"
            type="date"
            value={form.date}
            onChange={handleChange}
            className="form-input"
          />
          <select
            name="category"
            value={form.category}
            onChange={handleChange}
            className="form-input"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Saving..." : editId ? "Update Expense" : "Add Expense"}
          </button>
          {editId && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCancelEdit}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Filters and Search */}
      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="🔍 Search expenses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filters">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="filter-select"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Expense List */}
      {loading && !hasExpenses && (
        <div className="loading">Loading expenses...</div>
      )}

      {!loading && !hasExpenses && (
        <div className="empty-state">
          <div className="empty-icon">📝</div>
          <h3>No expenses found</h3>
          <p>
            {searchQuery
              ? "Try adjusting your search or filters"
              : "Start tracking your expenses by adding one above"}
          </p>
        </div>
      )}

      {hasExpenses &&
        Object.entries(expensesData).map(([date, items]) => (
          <div key={date} className="date-group">
            <div className="date-header">
              <span className="date-label">{formatDate(date)}</span>
              <span className="date-total">
                Total: ₹
                {Array.isArray(items)
                  ? items.reduce((sum, i) => sum + i.amount, 0).toFixed(2)
                  : "0.00"}
              </span>
            </div>

            {Array.isArray(items) &&
              items.map((exp) => {
                const categoryInfo =
                  CATEGORIES.find((c) => c.value === exp.category) ||
                  CATEGORIES[CATEGORIES.length - 1];
                return (
                  <div key={exp._id} className="expense-item">
                    <div className="expense-info">
                      <div className="expense-title">{exp.title}</div>
                      <div className="expense-meta">
                        <span
                          className="expense-category"
                          style={{ color: categoryInfo.color }}
                        >
                          {categoryInfo.label}
                        </span>
                        <span className="expense-amount">₹{exp.amount.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="actions">
                      <button
                        className="btn-edit"
                        onClick={() => handleEdit(exp)}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => handleDelete(exp._id)}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        ))}
    </div>
  );
}

export default Dashboard;
