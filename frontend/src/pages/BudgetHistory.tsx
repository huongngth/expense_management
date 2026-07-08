import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { api } from "../lib/api";
import { formatVND } from "../lib/mockData";

interface BudgetHistoryItem {
  id: string;
  amountLimit: number;
  originalAmountLimit?: number;
  amountSpent: number;
  percentUsed: number;
  startDate: string;
  endDate: string;
  category: {
    name: string;
    color: string;
  };
}

interface BudgetGroup {
  label: string;
  totalLimit: number;
  totalSpent: number;
  count: number;
  usagePercent: number;
  color?: string;
}

interface Category {
  id: string;
  name: string;
  type: string;
  color: string;
}

interface BudgetStats {
  totalBudgetedCategories: number;
  totalLimit: number;
  totalSpent: number;
  usagePercent: number;
  budgetedCategories: Array<{
    id: string;
    name: string;
    color: string;
  }>;
  unbudgetedCategoryCount: number;
  unbudgetedCategories: Array<{
    id: string;
    name: string;
    color: string;
  }>;
}

type ViewMode = "category" | "total";
type RangeMode = "month" | "year" | "custom";

const emptyStats: BudgetStats = {
  totalBudgetedCategories: 0,
  totalLimit: 0,
  totalSpent: 0,
  usagePercent: 0,
  budgetedCategories: [],
  unbudgetedCategoryCount: 0,
  unbudgetedCategories: [],
};

const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload || {};

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
      <p className="text-sm font-semibold text-slate-800">{label}</p>
      <p className="mt-2 text-xs text-emerald-600">
        Đã chi: <strong>{formatVND(row.totalSpent || 0)}</strong>
      </p>
      <p className="text-xs text-blue-600">
        Ngân sách: <strong>{formatVND(row.totalLimit || 0)}</strong>
      </p>
      <p className="text-xs text-slate-600">
        Tỉ lệ sử dụng: <strong>{row.usagePercent || 0}%</strong>
      </p>
    </div>
  );
};

export function BudgetHistory() {
  const today = new Date();
  const currentYear = today.getFullYear();

  const [viewMode, setViewMode] = useState<ViewMode>("category");
  const [rangeMode, setRangeMode] = useState<RangeMode>("month");
  const [selectedYear, setSelectedYear] = useState(String(currentYear));
  const [selectedMonth, setSelectedMonth] = useState(String(today.getMonth() + 1));
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [historyGroups, setHistoryGroups] = useState<BudgetGroup[]>([]);
  const [historyItems, setHistoryItems] = useState<BudgetHistoryItem[]>([]);
  const [stats, setStats] = useState<BudgetStats>(emptyStats);
  const [isLoading, setIsLoading] = useState(true);

  const yearOptions = useMemo(
    () => [currentYear, currentYear - 1, currentYear - 2, currentYear - 3, currentYear - 4],
    [currentYear],
  );

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => ({
        value: String(i + 1),
        label: new Date(0, i).toLocaleString("vi-VN", { month: "long" }),
      })),
    [],
  );

  const expenseCategories = categories.filter((category) => category.type === "EXPENSE");

  const fetchCategories = async () => {
    try {
      const data = await api.get("/api/categories");
      setCategories(data || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      params.append("viewMode", viewMode);
      params.append("rangeMode", rangeMode);
      if (selectedYear) params.append("year", selectedYear);
      if (rangeMode === "month" && selectedMonth) params.append("month", selectedMonth);
      if (rangeMode === "custom") {
        if (startDate) params.append("startDate", startDate);
        if (endDate) params.append("endDate", endDate);
      }
      if (selectedCategory) params.append("categoryId", selectedCategory);

      const data = await api.get(`/api/budgets/history?${params.toString()}`);
      setHistoryGroups(data.groups || []);
      setHistoryItems(data.items || []);
      setStats(data.stats || emptyStats);
    } catch (error) {
      console.error("Error fetching budget history:", error);
      setHistoryGroups([]);
      setHistoryItems([]);
      setStats(emptyStats);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [viewMode, rangeMode, selectedYear, selectedMonth, startDate, endDate, selectedCategory]);

  const chartTitle =
    viewMode === "category"
      ? "Ngân sách và chi phí theo danh mục"
      : "Tổng ngân sách và chi phí";

  const detailTitle =
    viewMode === "category"
      ? "Chi tiết ngân sách theo danh mục"
      : "Chi tiết ngân sách trong khoảng chọn";

  return (
    <div className="h-full max-w-7xl mx-auto space-y-6">
      <div className="card p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "category", label: "Theo danh mục" },
            { id: "total", label: "Theo tổng ngân sách/chi phí" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setViewMode(tab.id as ViewMode)}
              className={`px-4 py-2 rounded-full border text-sm font-medium transition ${
                viewMode === tab.id
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-[1.2fr_1fr_1fr_1.1fr_1.2fr]">
          <div className="flex flex-col">
            <label className="text-xs text-slate-500 mb-1">Kiểu thời gian</label>
            <select
              value={rangeMode}
              onChange={(e) => setRangeMode(e.target.value as RangeMode)}
              className="input-field"
            >
              <option value="month">Theo tháng/năm</option>
              <option value="year">Theo cả năm</option>
              <option value="custom">Khoảng thời gian tùy chọn</option>
            </select>
          </div>

          {rangeMode !== "custom" ? (
            <>
              <div className="flex flex-col">
                <label className="text-xs text-slate-500 mb-1">Năm</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="input-field"
                >
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              {rangeMode === "month" ? (
                <div className="flex flex-col">
                  <label className="text-xs text-slate-500 mb-1">Tháng</label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="input-field"
                  >
                    {monthOptions.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="hidden md:block" />
              )}
            </>
          ) : (
            <>
              <div className="flex flex-col">
                <label className="text-xs text-slate-500 mb-1">Ngày bắt đầu</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="flex flex-col">
                <label className="text-xs text-slate-500 mb-1">Ngày kết thúc</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="input-field"
                />
              </div>
            </>
          )}

          <div className="flex flex-col">
            <label className="text-xs text-slate-500 mb-1">Danh mục chi phí (tùy chọn)</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input-field"
            >
              <option value="">Tất cả</option>
              {expenseCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800">{chartTitle}</h3>
          </div>
          <div className="h-[340px]">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : historyGroups.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={historyGroups}
                  margin={{ top: 10, right: 20, left: 30, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis
                    tickFormatter={(value) => formatVND(value)}
                    width={90}
                    tick={{ fill: "#475569", fontSize: 11 }}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend />
                  <Bar dataKey="totalSpent" name="Đã chi" fill="#10B981" />
                  <Bar dataKey="totalLimit" name="Ngân sách" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-slate-500">
                Không có dữ liệu ngân sách trong khoảng chọn.
              </div>
            )}
          </div>
        </div>

        <div className="card p-4">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Tóm tắt</h3>
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Tổng ngân sách</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {formatVND(stats.totalLimit)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Tổng chi</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {formatVND(stats.totalSpent)}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                Đã dùng {stats.usagePercent}% ngân sách
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Tổng số Danh mục có lập ngân sách</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {stats.totalBudgetedCategories}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {stats.budgetedCategories.length > 0 ? (
                  stats.budgetedCategories.map((category) => (
                    <span
                      key={category.id}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-xs font-medium text-slate-600 border border-slate-200"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      {category.name}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-slate-500">Chưa có danh mục nào được lập ngân sách.</span>
                )}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Danh mục chi phí chưa lập ngân sách</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">
                {stats.unbudgetedCategoryCount}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {stats.unbudgetedCategories.length > 0 ? (
                  stats.unbudgetedCategories.map((category) => (
                    <span
                      key={category.id}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-xs font-medium text-slate-600 border border-slate-200"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: category.color }}
                      />
                      {category.name}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-slate-500">Tất cả danh mục chi phí đã có ngân sách.</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-4">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">{detailTitle}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 text-slate-500 uppercase tracking-wide">
                  Danh mục
                </th>
                <th className="px-4 py-3 text-slate-500 uppercase tracking-wide">
                  Khoảng thời gian
                </th>
                <th className="px-4 py-3 text-slate-500 uppercase tracking-wide text-right">
                  Ngân sách
                </th>
                <th className="px-4 py-3 text-slate-500 uppercase tracking-wide text-right">
                  Đã chi
                </th>
                <th className="px-4 py-3 text-slate-500 uppercase tracking-wide text-right">
                  Sử dụng
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Đang tải...
                  </td>
                </tr>
              ) : historyItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Không tìm thấy ngân sách nào trong khoảng chọn.
                  </td>
                </tr>
              ) : (
                historyItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: item.category.color }}
                        />
                        <span className="font-medium text-slate-800">
                          {item.category.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-500">
                      {item.startDate} → {item.endDate}
                    </td>
                    <td className="px-4 py-4 text-right font-semibold text-slate-900">
                      {formatVND(item.amountLimit)}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-700">
                      {formatVND(item.amountSpent)}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          item.percentUsed >= 100
                            ? "bg-red-50 text-red-600"
                            : item.percentUsed >= 80
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-600"
                        }`}
                      >
                        {item.percentUsed}%
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
