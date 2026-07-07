import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { ArrowUpRight, ArrowDownRight, Wallet, ArrowRight } from "lucide-react";
import { formatVND } from "../lib/mockData";
import { api } from "../lib/api";

interface Budget {
  id: string;
  amountLimit: number;
  amountSpent: number;
  percentUsed: number;
  category: {
    name: string;
    color: string;
  };
  categoryId?: string;
}

interface DashboardData {
  summary: {
    totalBalance: number;
    totalIncomeThisMonth: number;
    totalExpenseThisMonth: number;
  };
  trendData: Array<{ period: string; income: number; expense: number }>;
  categoryStats: Array<{ name: string; value: number; color: string }>;
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    categoryName: string;
    categoryColor: string;
    accountName: string;
    fromAccountName?: string | null;
    toAccountName?: string | null;
    transactionDate: string;
    description: string;
  }>;
}

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [preset, setPreset] = useState<
    "CUSTOM" | "LAST_7" | "LAST_15" | "LAST_30" | ""
  >("");
  const [activeTab, setActiveTab] = useState<"selected period" | "all-time">("selected period");

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      let qs = "";
      if (activeTab === "all-time") {
        qs = "?allTime=true";
      } else if (startDate && endDate) {
        qs = `?startDate=${startDate}&endDate=${endDate}`;
      }
      const summaryData = await api.get(`/api/dashboard/summary${qs}`);
      // Get categories and use their currentBudget as source of truth for the Budget Overview
      const categoriesData = await api.get(`/api/categories${qs}`);
      setData(summaryData);
      const budgetsFromCategories = (categoriesData || [])
        .filter((c: any) => c && c.currentBudget)
        .map((c: any) => ({
          id: c.currentBudget.id,
          amountLimit: c.currentBudget.amountLimit,
          amountSpent: c.currentBudget.amountSpent,
          percentUsed: c.currentBudget.percentUsed,
          category: { name: c.name, color: c.color },
          categoryId: c.id,
        }));
      setBudgets(budgetsFromCategories.slice(0, 4));
    } catch (err) {
      console.error("Error fetching dashboard summary:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Re-fetch when date filters or activeTab changes
  useEffect(() => {
    fetchDashboardData();
  }, [startDate, endDate, activeTab]);

  const formatISODate = (d: Date) => d.toISOString().split("T")[0];

  const applyPreset = (p: "LAST_7" | "LAST_15" | "LAST_30") => {
    const today = new Date();
    let days = 7;
    if (p === "LAST_15") days = 15;
    if (p === "LAST_30") days = 30;
    const start = new Date();
    start.setDate(today.getDate() - (days - 1));
    setStartDate(formatISODate(start));
    setEndDate(formatISODate(today));
    setPreset(p);
  };

  const getSelectedPeriodLabel = () => {
    if (preset === "LAST_7") return "Last 7 days";
    if (preset === "LAST_15") return "Last 15 days";
    if (preset === "LAST_30") return "Last 30 days";
    if (startDate && endDate) {
      const start = new Date(startDate).toLocaleDateString("vi-VN");
      const end = new Date(endDate).toLocaleDateString("vi-VN");
      return `${start} - ${end}`;
    }
    return "Tháng này";
  };

  const summary = data?.summary;
  const trendData = data?.trendData || [];
  const categoryStats = data?.categoryStats || [];
  const recentTransactions = data?.recentTransactions || [];
  const amountClass = (transactionType: string) => {
    if (transactionType === "INCOME") return "text-emerald-600";
    if (transactionType === "TRANSFER") return "text-sky-600";
    return "text-slate-800";
  };
  const amountPrefix = (transactionType: string) => {
    if (transactionType === "INCOME") return "+";
    if (transactionType === "EXPENSE") return "-";
    return "";
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-4">

        {activeTab === "selected period" && (
          <div className="flex items-center gap-3 mt-3 sm:mt-0">
            <div className="hidden sm:flex items-center gap-2">
              <button
                onClick={() => applyPreset("LAST_7")}
                className={`px-3 py-1 rounded-md text-sm ${preset === "LAST_7" ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-700"}`}
              >
                Last 7 days
              </button>
              <button
                onClick={() => applyPreset("LAST_15")}
                className={`px-3 py-1 rounded-md text-sm ${preset === "LAST_15" ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-700"}`}
              >
                Last 15 days
              </button>
              <button
                onClick={() => applyPreset("LAST_30")}
                className={`px-3 py-1 rounded-md text-sm ${preset === "LAST_30" ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-700"}`}
              >
                Last 30 days
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPreset("CUSTOM");
                }}
                className="input-field h-9"
              />
              <span className="text-slate-400">—</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPreset("CUSTOM");
                }}
                className="input-field h-9"
              />
              <button
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setPreset("");
                }}
                className="px-3 py-1 rounded-md text-sm bg-slate-100 text-slate-600"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 -mb-2">
        {(["selected period", "all-time"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-3 px-4 font-medium text-sm transition-colors relative border-b-2 ${
              activeTab === tab
                ? "border-emerald-500 text-emerald-600 font-semibold"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            {tab === "selected period" ? getSelectedPeriodLabel() : "Lũy kế"}
          </button>
        ))}
      </div>

      {isLoading || !data || !summary ? (
        <div className="flex justify-center items-center h-full min-h-[400px]">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="card p-5 flex flex-col">
              <div className="flex items-center text-slate-500 mb-2">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center mr-3">
                  <ArrowUpRight className="w-4 h-4 text-emerald-600" />
                </div>
                <span className="font-medium text-sm">
                  {activeTab === "all-time"
                    ? "Tổng thu nhập (Lũy kế)"
                    : `Tổng thu nhập (${getSelectedPeriodLabel()})`}
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-800 font-mono">
                {formatVND(summary.totalIncomeThisMonth)}
              </div>
            </div>

            <div className="card p-5 flex flex-col">
              <div className="flex items-center text-slate-500 mb-2">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center mr-3">
                  <ArrowDownRight className="w-4 h-4 text-red-600" />
                </div>
                <span className="font-medium text-sm">
                  {activeTab === "all-time"
                    ? "Tổng chi tiêu (Lũy kế)"
                    : `Tổng chi tiêu (${getSelectedPeriodLabel()})`}
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-800 font-mono">
                {formatVND(summary.totalExpenseThisMonth)}
              </div>
            </div>

            <div className="card p-5 flex flex-col bg-navy-900 text-white border-transparent">
              <div className="flex items-center text-navy-200 mb-2">
                <div className="w-8 h-8 rounded-full bg-navy-800 flex items-center justify-center mr-3">
                  <Wallet className="w-4 h-4 text-navy-200" />
                </div>
                <span className="font-medium text-sm">Tổng số tiền còn lại</span>
              </div>
              <div className="text-2xl font-bold text-white font-mono">
                {formatVND(summary.totalIncomeThisMonth - summary.totalExpenseThisMonth)}
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Trend Chart */}
            <div className="card p-5 lg:col-span-2">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">
                Thu nhập và Chi tiêu
              </h3>
              <div className="h-80">
                {trendData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={trendData}
                      margin={{ top: 10, right: 15, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                      />
                      <XAxis
                        dataKey="period"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 12 }}
                        dy={5}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 11 }}
                        width={80}
                        tickFormatter={(value) => {
                          if (value >= 1000000)
                            return `${(value / 1000000).toFixed(1)} tr`;
                          if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
                          return value;
                        }}
                      />
                      <Tooltip
                        cursor={{ fill: "#f1f5f9" }}
                        formatter={(value: number) => [formatVND(value), ""]}
                        contentStyle={{
                          borderRadius: "8px",
                          border: "none",
                          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                        }}
                      />
                      <Legend
                        verticalAlign="top"
                        align="right"
                        iconType="circle"
                        iconSize={8}
                        wrapperStyle={{ fontSize: "13px", paddingBottom: "8px" }}
                      />
                      <Bar
                        dataKey="income"
                        name="Thu nhập"
                        fill="#10B981"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={40}
                      />
                      <Bar
                        dataKey="expense"
                        name="Chi tiêu"
                        fill="#EF4444"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={40}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                    Không có dữ liệu xu hướng.
                  </div>
                )}
              </div>
            </div>

            {/* Category Donut Chart */}
            <div className="card p-5">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">
                Chi tiêu theo danh mục
              </h3>
              <div className="h-64">
                {categoryStats.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryStats}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {categoryStats.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => formatVND(value)}
                        contentStyle={{
                          borderRadius: "8px",
                          border: "none",
                          boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                    {activeTab === "all-time"
                      ? "Chưa có chi tiêu nào được ghi nhận."
                      : "Chưa có chi tiêu nào được ghi nhận trong tháng này."}
                  </div>
                )}
              </div>
              <div className="mt-2 space-y-2">
                {categoryStats.slice(0, 4).map((stat, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center">
                      <div
                        className="w-3 h-3 rounded-full mr-2"
                        style={{ backgroundColor: stat.color }}
                      />
                      <span className="text-slate-600">{stat.name}</span>
                    </div>
                    <span className="font-medium text-slate-800 font-mono">
                      {formatVND(stat.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Transactions */}
            <div className="card p-0 overflow-hidden flex flex-col">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-800">
                  Giao dịch gần đây
                </h3>
                <Link
                  to="/transactions"
                  className="text-sm font-medium text-emerald-600 hover:text-emerald-700 flex items-center"
                >
                  Xem tất cả <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100 flex-1">
                {recentTransactions.map((txn) => (
                  <div
                    key={txn.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white"
                        style={{ backgroundColor: txn.categoryColor }}
                      >
                        {txn.categoryName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          {txn.description}
                        </p>
                        <div className="flex items-center text-xs text-slate-500 mt-0.5">
                          <span>{txn.categoryName}</span>
                          <span className="mx-1.5">•</span>
                          <span>{txn.accountName}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-sm font-bold font-mono ${amountClass(txn.type)}`}
                      >
                        {amountPrefix(txn.type)}
                        {formatVND(txn.amount)}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(txn.transactionDate).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Budget Overview */}
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-800">
                  Theo dõi ngân sách
                </h3>
                <Link
                  to="/budget-history"
                  className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
                >
                  Xem lịch sử
                </Link>
              </div>
              <div className="space-y-5">
                {budgets.length > 0 ? (
                  budgets.map((budget) => {
                    const isOver = budget.percentUsed >= 100;
                    const isWarning = budget.percentUsed >= 80 && !isOver;
                    let progressColor = "bg-emerald-500";
                    if (isOver) progressColor = "bg-red-500";
                    else if (isWarning) progressColor = "bg-amber-500";

                    return (
                      <div key={budget.id}>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="font-medium text-slate-700">
                            {budget.category.name}
                          </span>
                          <span className="text-slate-500 font-mono">
                            <span
                              className={
                                isOver
                                  ? "text-red-600 font-medium"
                                  : "text-slate-800"
                              }
                            >
                              {formatVND(budget.amountSpent)}
                            </span>
                            {" / "}
                            {formatVND(budget.amountLimit)}
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className={`h-2.5 rounded-full ${progressColor}`}
                            style={{
                              width: `${Math.min(budget.percentUsed, 100)}%`,
                            }}
                          />
                        </div>
                        <div className="mt-1 text-xs text-right text-slate-500">
                          đã dùng {budget.percentUsed}%
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-slate-400 text-sm text-center py-6">
                    Chưa có ngân sách hoạt động. Tạo ngân sách mới để theo dõi chi
                    tiêu!
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
