import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Utensils,
  Car,
  ShoppingBag,
  Zap,
  Briefcase,
  Gift,
  X,
  Target,
  HeartPulse,
  Plane,
  Home,
  Receipt,
  Coffee,
  GraduationCap,
  PiggyBank,
  WalletCards,
  CircleDollarSign
} from 'lucide-react';
import { api } from '../lib/api';
import { formatVND } from '../lib/mockData';

interface BudgetInfo {
  id: string;
  amountLimit: number;
  amountSpent: number;
  percentUsed: number;
  startDate: string;
  endDate: string;
  budgetCount?: number;
  originalAmountLimit?: number;
  configuredLimit?: number;
  uncoveredSpent?: number;
}

interface Category {
  id: string;
  name: string;
  type: string;
  icon: string;
  color: string;
  totalSpent?: number;
  currentBudget?: BudgetInfo | null;
}

export function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');

  // Watch tabs states
  const [watchTab, setWatchTab] = useState<'PERIOD' | 'ALL_TIME'>('PERIOD');
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [preset, setPreset] = useState<
    "CUSTOM" | "LAST_7" | "LAST_15" | "LAST_30" | ""
  >("");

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
    if (preset === "LAST_7") return "7 ngày qua";
    if (preset === "LAST_15") return "15 ngày qua";
    if (preset === "LAST_30") return "30 ngày qua";
    if (startDate && endDate) {
      const start = new Date(startDate).toLocaleDateString("vi-VN");
      const end = new Date(endDate).toLocaleDateString("vi-VN");
      return `${start} - ${end}`;
    }
    return "Tháng này";
  };

  const [name, setName] = useState('');
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [icon, setIcon] = useState('utensils');
  const [color, setColor] = useState('#F59E0B');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Budget modal state
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetAmountLimit, setBudgetAmountLimit] = useState('');
  const [budgetStartDate, setBudgetStartDate] = useState('');
  const [budgetEndDate, setBudgetEndDate] = useState('');
  const [categoryBudgets, setCategoryBudgets] = useState<any[]>([]);

  // Category Detail Modal State
  const [detailCategory, setDetailCategory] = useState<Category | null>(null);
  const [detailBudgets, setDetailBudgets] = useState<any[]>([]);
  const [detailTransactions, setDetailTransactions] = useState<any[]>([]);
  const [isDetailLoading, setIsDetailLoading] = useState(false);

  const parseMoneyInput = (value: string) => value.replace(/[^\d]/g, '');
  const formatMoneyInput = (value: string) => {
    const digits = parseMoneyInput(value);
    return digits ? Number(digits).toLocaleString('vi-VN') : '';
  };
  const appendMoneyShortcut = (suffix: string) => {
    setBudgetAmountLimit((current) => `${parseMoneyInput(current)}${suffix}`);
  };

  const handleViewDetails = async (category: Category) => {
    setDetailCategory(category);
    setIsDetailLoading(true);
    try {
      // Fetch budget history
      const budgetData = await api.get('/api/budgets');
      setDetailBudgets((budgetData || []).filter((item: any) => item.categoryId === category.id));

      // Fetch recent transactions
      const txData = await api.get(`/api/transactions?categoryId=${category.id}&limit=5`);
      setDetailTransactions(txData.data || []);
    } catch (err) {
      console.error('Error fetching category details:', err);
    } finally {
      setIsDetailLoading(false);
    }
  };

  const resetBudgetForm = () => {
    setEditingBudgetId(null);
    setBudgetAmountLimit('');
    setBudgetStartDate('');
    setBudgetEndDate('');
  };

  const openAddCategory = (categoryType: 'EXPENSE' | 'INCOME') => {
    setName('');
    setType(categoryType);
    setIcon(categoryType === 'EXPENSE' ? 'shopping-bag' : 'circle-dollar-sign');
    setColor(categoryType === 'EXPENSE' ? '#EA580C' : '#059669');
    setError('');
    setCategoryBudgets([]);
    resetBudgetForm();
    setIsAddModalOpen(true);
  };

  const loadCategoryBudgets = async (categoryId: string) => {
    const budgetData = await api.get('/api/budgets');
    const categoryBudgetItems = (budgetData || []).filter((item: any) => item.categoryId === categoryId);
    setCategoryBudgets(categoryBudgetItems);
    return categoryBudgetItems;
  };

  const openEditCategory = async (category: Category, budgetToEdit?: any) => {
    setEditingCategory(category);
    setName(category.name);
    setType(category.type as 'EXPENSE' | 'INCOME');
    setIcon(category.icon);
    setColor(category.color);
    setError('');
    resetBudgetForm();
    setCategoryBudgets([]);
    setIsEditModalOpen(true);

    if (category.type === 'EXPENSE') {
      await loadCategoryBudgets(category.id);
    }

    if (budgetToEdit) {
      setEditingBudgetId(budgetToEdit.id);
      setBudgetAmountLimit(String(budgetToEdit.amountLimit));
      setBudgetStartDate(budgetToEdit.startDate);
      setBudgetEndDate(budgetToEdit.endDate);
    }
  };

  const handleSaveBudget = async () => {
    if (!editingCategory || !budgetAmountLimit) return;
    if (!budgetStartDate || !budgetEndDate) {
      setError('Vui lòng chọn ngày bắt đầu và ngày kết thúc ngân sách.');
      return;
    }

    const payload = {
      amountLimit: parseFloat(budgetAmountLimit),
      startDate: budgetStartDate,
      endDate: budgetEndDate,
    };

    if (editingBudgetId) {
      await api.put(`/api/budgets/${editingBudgetId}`, payload);
    } else {
      await api.post('/api/budgets', {
        categoryId: editingCategory.id,
        ...payload,
      });
    }

    await loadCategoryBudgets(editingCategory.id);
    resetBudgetForm();
    fetchCategories();
  };

  const fetchCategories = async (
    currentWatchTab: 'PERIOD' | 'ALL_TIME' = watchTab,
    currentStartDate: string = startDate,
    currentEndDate: string = endDate
  ) => {
    try {
      setIsLoading(true);
      let url = '/api/categories';
      if (currentWatchTab === 'PERIOD') {
        let start = currentStartDate;
        let end = currentEndDate;

        if (!start || !end) {
          const today = new Date();
          const startOfThisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
          const endOfThisMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
          start = formatISODate(startOfThisMonth);
          end = formatISODate(endOfThisMonth);
        }

        url += `?startDate=${start}&endDate=${end}`;
      }
      const data = await api.get(url);
      setCategories(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories(watchTab, startDate, endDate);
  }, [watchTab, startDate, endDate]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setError('');
    try {
      if (type === 'EXPENSE' && budgetAmountLimit && (!budgetStartDate || !budgetEndDate)) {
        setError('Vui lòng chọn ngày bắt đầu và ngày kết thúc ngân sách.');
        return;
      }

      const createdCategory = await api.post('/api/categories', {
        name,
        type,
        icon,
        color
      });
      if (type === 'EXPENSE' && budgetAmountLimit) {
        await api.post('/api/budgets', {
          categoryId: createdCategory.id,
          amountLimit: parseFloat(budgetAmountLimit),
          startDate: budgetStartDate,
          endDate: budgetEndDate,
        });
      }
      setName('');
      setIcon('utensils');
      setColor('#F59E0B');
      resetBudgetForm();
      setIsAddModalOpen(false);
      fetchCategories();
    } catch (err: any) {
      setError(err.message || 'Tạo danh mục thất bại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa danh mục này không? Thao tác này cũng sẽ xóa tất cả giao dịch liên quan.')) {
      return;
    }
    try {
      await api.delete(`/api/categories/${id}`);
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Xóa danh mục thất bại.');
    }
  };

  const handleDeleteBudget = async (budgetId: string) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa ngân sách này không?')) return;
    try {
      await api.delete(`/api/budgets/${budgetId}`);
      if (editingCategory) {
        await loadCategoryBudgets(editingCategory.id);
      }
      if (detailCategory) {
        const budgetData = await api.get('/api/budgets');
        setDetailBudgets((budgetData || []).filter((item: any) => item.categoryId === detailCategory.id));
      }
      if (editingBudgetId === budgetId) {
        resetBudgetForm();
      }
      fetchCategories();
    } catch (err: any) {
      alert(err.message || 'Xóa ngân sách thất bại.');
    }
  };

  const getIconComponent = (iconName: string) => {
    switch (iconName) {
      case 'utensils':
        return <Utensils className="w-5 h-5" />;
      case 'car':
        return <Car className="w-5 h-5" />;
      case 'shopping-bag':
        return <ShoppingBag className="w-5 h-5" />;
      case 'zap':
        return <Zap className="w-5 h-5" />;
      case 'briefcase':
        return <Briefcase className="w-5 h-5" />;
      case 'gift':
        return <Gift className="w-5 h-5" />;
      case 'heart-pulse':
        return <HeartPulse className="w-5 h-5" />;
      case 'plane':
        return <Plane className="w-5 h-5" />;
      case 'home':
        return <Home className="w-5 h-5" />;
      case 'receipt':
        return <Receipt className="w-5 h-5" />;
      case 'coffee':
        return <Coffee className="w-5 h-5" />;
      case 'graduation-cap':
        return <GraduationCap className="w-5 h-5" />;
      case 'piggy-bank':
        return <PiggyBank className="w-5 h-5" />;
      case 'wallet-cards':
        return <WalletCards className="w-5 h-5" />;
      case 'circle-dollar-sign':
        return <CircleDollarSign className="w-5 h-5" />;
      case 'medical-plus':
        return <Plus className="w-5 h-5" />;
      default:
        return <div className="w-5 h-5 rounded-full bg-slate-200" />;
    }
  };

  const expenseCategories = categories.filter((c) => c.type === 'EXPENSE');
  const incomeCategories = categories.filter((c) => c.type === 'INCOME');

  const colorPresets = [
    '#F59E0B',
    '#2563EB',
    '#EC4899',
    '#7C3AED',
    '#059669',
    '#0891B2',
    '#DC2626',
    '#475569',
    '#EA580C',
    '#16A34A',
    '#9333EA',
    '#0F766E'
  ];

  const iconOptions = [
    { value: 'shopping-bag', label: 'Mua sam' },
    { value: 'medical-plus', label: 'Y te dau cong' },
    { value: 'heart-pulse', label: 'Y te' },
    { value: 'utensils', label: 'An uong' },
    { value: 'plane', label: 'Du lich' },
    { value: 'receipt', label: 'Chi phí cố định' },
    { value: 'zap', label: 'Dien nuoc' },
    { value: 'car', label: 'Di chuyen' },
    { value: 'coffee', label: 'Ca phe' },
    { value: 'graduation-cap', label: 'Giao duc' },
    { value: 'home', label: 'Nha cua' },
    { value: 'wallet-cards', label: 'Vi/Tai khoan' },
    { value: 'briefcase', label: 'Cong viec' },
    { value: 'gift', label: 'Qua tang' },
    { value: 'piggy-bank', label: 'Tiet kiem' },
    { value: 'circle-dollar-sign', label: 'Thu nhap' },
  ];

  const CategoryList = ({ cats }: { cats: Category[] }) => (
    <>
      {cats.map((category) => {
        const budget = category.currentBudget;
        const totalSpent = category.totalSpent || 0;
        const hasBudget = !!budget;
        
        const budgetSpent = hasBudget ? budget.amountSpent : 0;
        const percentUsed = hasBudget ? budget.percentUsed : 0;
        const barPercent = Math.min(percentUsed, 100);

        let statusText = 'Trong ngân sách';
        let statusBg = 'bg-emerald-50';
        let statusColor = 'text-emerald-600';
        let progressColor = 'bg-emerald-500';

        if (hasBudget) {
          if (percentUsed >= 100) {
            statusText = 'Vượt ngân sách';
            statusBg = 'bg-red-50';
            statusColor = 'text-red-600';
            progressColor = 'bg-red-500';
          } else if (percentUsed >= 90) {
            statusText = 'Sắp chạm ngân sách';
            statusBg = 'bg-amber-50';
            statusColor = 'text-amber-600';
            progressColor = 'bg-amber-500';
          }
        }

        const remaining = hasBudget ? Math.round(budget.amountLimit - budgetSpent) : 0;

        return (
          <div
            key={category.id}
            onClick={() => handleViewDetails(category)}
            className="card p-4 flex flex-col group hover:border-slate-300 hover:shadow-md transition-all duration-300 justify-between min-h-[160px] cursor-pointer"
          >
            <div>
              {/* Card Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm transition-transform duration-300 group-hover:scale-105"
                    style={{ backgroundColor: category.color }}
                  >
                    {getIconComponent(category.icon)}
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800 text-sm md:text-base">{category.name}</h4>
                    <p className="text-xs text-slate-400">{category.type === 'EXPENSE' ? 'Chi phí' : 'Thu nhập'}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditCategory(category);
                    }}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCategory(category.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Progress Bar & Budgets Info */}
              {hasBudget ? (
                <div className="space-y-2.5 mt-2">
                  <div className="flex justify-between items-baseline text-xs text-slate-500">
                    <span>Đã dùng: <strong className="text-slate-800 font-semibold">{formatVND(budgetSpent)}</strong></span>
                    <span>ngân sách: <strong className="text-slate-800 font-semibold">{formatVND(budget.amountLimit)}</strong></span>
                  </div>

                  <div className="relative w-full bg-slate-100 rounded-full h-3.5 overflow-hidden border border-slate-200/40 shadow-inner">
                    <div
                      className={`${progressColor} h-full rounded-full transition-all duration-700 ease-out shadow-sm`}
                      style={{ width: `${barPercent}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-end pr-2 text-[9px] font-bold text-slate-700 mix-blend-difference">
                      {percentUsed}%
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs mt-1.5 bg-slate-50 p-2 rounded-lg border border-slate-100 shadow-sm">
                    <span className={remaining >= 0 ? "text-emerald-700 font-semibold" : "text-red-700 font-semibold"}>
                      {remaining >= 0 ? `${formatVND(remaining)}` : `- ${formatVND(Math.abs(remaining))}`}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wider uppercase ${statusBg} ${statusColor} border border-current/10`}>
                      {statusText}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col justify-end">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500">{category.type === 'EXPENSE' ? 'Tổng chi' : 'Tổng thu nhập'}:</span>
                    <span className="font-bold text-slate-800 text-sm">{formatVND(totalSpent)}</span>
                  </div>
                  {category.type === 'EXPENSE' && (
                    <p className="text-[10px] text-slate-400 mt-1 text-right">Chưa thiết lập ngân sách</p>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </>
  );

  return (
    <div className="space-y-6 mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-4">

        {watchTab === 'PERIOD' && (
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

      {/* Tabs matching Dashboard.tsx */}
      <div className="flex border-b border-slate-200 -mb-2">
        {[
          { id: 'PERIOD', label: watchTab === 'PERIOD' ? `${getSelectedPeriodLabel()}` : 'Theo giai đoạn' },
          { id: 'ALL_TIME', label: 'Lũy kế' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setWatchTab(tab.id as any)}
            className={`py-3 px-4 font-medium text-sm transition-colors relative border-b-2 ${
              watchTab === tab.id
                ? 'border-emerald-500 text-emerald-600 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="hidden md:grid grid-cols-3 gap-8">
            <div className="col-span-2">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <h3 className="text-lg font-semibold text-slate-800 flex items-center">
                    <span className="w-2 h-2 rounded-full bg-red-500 mr-2"></span>
                    Danh mục Chi phí
                  </h3>
                  <span className="text-sm text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                    {expenseCategories.length}
                  </span>
                </div>
                <button
                  onClick={() => {
                    openAddCategory('EXPENSE');
                  }}
                  className="btn-primary py-1.5 px-3 text-sm flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Tạo mới
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {expenseCategories.length > 0 ? (
                  <CategoryList cats={expenseCategories} />
                ) : (
                  <div className="col-span-2">
                    <button
                      onClick={() => {
                        openAddCategory('EXPENSE');
                      }}
                      className="w-full card p-4 border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-emerald-400 transition-colors flex items-center justify-center text-slate-500 hover:text-emerald-600 group min-h-[74px]"
                    >
                      <Plus className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                      <span className="font-medium">Thêm danh mục</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="col-span-1">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <h3 className="text-lg font-semibold text-slate-800 flex items-center">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></span>
                    Danh mục Thu nhập
                  </h3>
                  <span className="text-sm text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                    {incomeCategories.length}
                  </span>
                </div>
                <button
                  onClick={() => {
                    openAddCategory('INCOME');
                  }}
                  className="btn-primary py-1.5 px-3 text-sm flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  Tạo mới
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4">
                {incomeCategories.length > 0 ? (
                  <CategoryList cats={incomeCategories} />
                ) : (
                  <button
                      onClick={() => {
                        openAddCategory('INCOME');
                      }}
                    className="card p-4 border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-emerald-400 transition-colors flex items-center justify-center text-slate-500 hover:text-emerald-600 group min-h-[74px]"
                  >
                    <Plus className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                    <span className="font-medium">Thêm danh mục</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="md:hidden space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex p-1 bg-slate-200 rounded-lg flex-1">
                <button
                  onClick={() => setActiveTab('EXPENSE')}
                  className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'EXPENSE' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Chi phí
                </button>
                <button
                  onClick={() => setActiveTab('INCOME')}
                  className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'INCOME' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  Thu nhập
                </button>
              </div>
              <button
                onClick={() => {
                  openAddCategory(activeTab);
                }}
                className="btn-primary p-2.5 rounded-xl flex items-center justify-center"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            <div>
              <CategoryList cats={activeTab === 'EXPENSE' ? expenseCategories : incomeCategories} />
            </div>
          </div>
        </>
      )}

      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150">
            <button
              onClick={() => {
                setIsAddModalOpen(false);
                resetBudgetForm();
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-navy-900 mb-4">Thêm danh mục mới</h3>
            
            {error && (
              <div className="mb-4 p-2 bg-red-50 text-red-600 rounded text-sm border border-red-200">
                {error}
              </div>
            )}

            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tên danh mục
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                  placeholder="Ví dụ: Sức khỏe, Cà phê, Tiền nhà"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Loại danh mục
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as 'EXPENSE' | 'INCOME')}
                  className="input-field"
                >
                  <option value="EXPENSE">Chi phí</option>
                  <option value="INCOME">Thu nhập</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Biểu tượng
                </label>
                <select
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="input-field"
                >
                  <option value="utensils">Ăn uống (utensils)</option>
                  <option value="car">Di chuyển (car)</option>
                  <option value="shopping-bag">Mua sắm (shopping-bag)</option>
                  <option value="zap">Dịch vụ tiện ích (zap)</option>
                  <option value="briefcase">Công việc (briefcase)</option>
                  <option value="gift">Quà tặng (gift)</option>
                  {iconOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Chọn màu sắc
                </label>
                <div className="flex flex-wrap gap-2">
                  {colorPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setColor(preset)}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${color === preset ? 'border-slate-800 scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: preset }}
                    />
                  ))}
                </div>
              </div>

              {type === 'EXPENSE' && (
                <div className="border-t border-slate-200 pt-4 space-y-3">
                  <h4 className="text-sm font-semibold text-slate-700 flex items-center">
                    <Target className="w-4 h-4 mr-2" />
                    Ngân sách ban đầu
                  </h4>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Ngân sách (VND)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatMoneyInput(budgetAmountLimit)}
                      onChange={(e) => setBudgetAmountLimit(parseMoneyInput(e.target.value))}
                      className="input-field"
                      placeholder="Ví dụ: 2.000.000"
                    />
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" onClick={() => appendMoneyShortcut('000')} className="px-2 py-1 text-xs rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200">+000</button>
                      <button type="button" onClick={() => appendMoneyShortcut('000000')} className="px-2 py-1 text-xs rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200">+000.000</button>
                      <button type="button" onClick={() => setBudgetAmountLimit('1000000')} className="px-2 py-1 text-xs rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200">1.000.000</button>
                    </div>
                  </div>
                  {budgetAmountLimit && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Từ ngày</label>
                        <input
                          type="date"
                          value={budgetStartDate}
                          onChange={(e) => setBudgetStartDate(e.target.value)}
                          className="input-field"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Đến ngày</label>
                        <input
                          type="date"
                          value={budgetEndDate}
                          onChange={(e) => setBudgetEndDate(e.target.value)}
                          className="input-field"
                          required
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    resetBudgetForm();
                  }}
                  className="btn-secondary flex-1"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary flex-1"
                >
                  {isSubmitting ? 'Đang tạo...' : 'Tạo danh mục'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isEditModalOpen && editingCategory && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setIsEditModalOpen(false);
                setEditingCategory(null);
                setCategoryBudgets([]);
                resetBudgetForm();
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-navy-900 mb-4">Sửa danh mục</h3>
            {error && (
              <div className="mb-4 p-2 bg-red-50 text-red-600 rounded text-sm border border-red-200">
                {error}
              </div>
            )}

            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!editingCategory) return;
              setIsSubmitting(true);
              setError('');
              try {
                await api.put(`/api/categories/${editingCategory.id}`, {
                  name,
                  type,
                  icon,
                  color
                });

                if (false && budgetAmountLimit) {
                  if (editingBudgetId) {
                    await api.put(`/api/budgets/${editingBudgetId}`, {
                      amountLimit: parseFloat(budgetAmountLimit),
                      startDate: budgetStartDate,
                      endDate: budgetEndDate,
                    });
                  } else {
                    await api.post('/api/budgets', {
                      categoryId: editingCategory.id,
                      amountLimit: parseFloat(budgetAmountLimit),
                      startDate: budgetStartDate,
                      endDate: budgetEndDate,
                    });
                  }
                } else if (editingBudgetId) {
                  await api.delete(`/api/budgets/${editingBudgetId}`);
                }

                setIsEditModalOpen(false);
                setEditingCategory(null);
                setCategoryBudgets([]);
                setEditingBudgetId(null);
                setName('');
                setIcon('utensils');
                setColor('#F59E0B');
                setBudgetAmountLimit('');
                setBudgetStartDate('');
                setBudgetEndDate('');
                fetchCategories();
              } catch (err: any) {
                setError(err.message || 'Cập nhật danh mục thất bại.');
              } finally {
                setIsSubmitting(false);
              }
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tên danh mục
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Loại danh mục
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as 'EXPENSE' | 'INCOME')}
                  className="input-field"
                >
                  <option value="EXPENSE">Chi phí</option>
                  <option value="INCOME">Thu nhập</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Biểu tượng
                </label>
                <select
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="input-field"
                >
                  <option value="utensils">Ăn uống (utensils)</option>
                  <option value="car">Di chuyển (car)</option>
                  <option value="shopping-bag">Mua sắm (shopping-bag)</option>
                  <option value="zap">Dịch vụ tiện ích (zap)</option>
                  <option value="briefcase">Công việc (briefcase)</option>
                  <option value="gift">Quà tặng (gift)</option>
                  {iconOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Chọn màu sắc
                </label>
                <div className="flex flex-wrap gap-2">
                  {colorPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setColor(preset)}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${color === preset ? 'border-slate-800 scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: preset }}
                    />
                  ))}
                </div>
              </div>

              {type === 'EXPENSE' && (
                <div className="border-t border-slate-200 pt-4 mt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-700 flex items-center">
                      <Target className="w-4 h-4 mr-2" />
                      Ngân sách theo giai đoạn
                    </h4>
                    <button
                      type="button"
                      onClick={resetBudgetForm}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
                    >
                      Thêm mới
                    </button>
                  </div>

                  {categoryBudgets.length > 0 ? (
                    <div className="border border-slate-100 rounded-lg overflow-hidden">
                      <div className="max-h-40 overflow-y-auto divide-y divide-slate-100">
                        {categoryBudgets.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-3 p-3">
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-800">{formatVND(item.amountLimit)}</p>
                              <p className="text-[11px] text-slate-500">{item.startDate} - {item.endDate}</p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBudgetId(item.id);
                                  setBudgetAmountLimit(String(item.amountLimit));
                                  setBudgetStartDate(item.startDate);
                                  setBudgetEndDate(item.endDate);
                                }}
                                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md"
                                title="Sửa ngân sách"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBudget(item.id)}
                                className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md"
                                title="Xóa ngân sách"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                      Chưa có ngân sách nào cho danh mục này.
                    </div>
                  )}

                  <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        {editingBudgetId ? 'Sửa giai đoạn ngân sách' : 'Thêm giai đoạn ngân sách'}
                      </span>
                      {editingBudgetId && (
                        <button
                          type="button"
                          onClick={resetBudgetForm}
                          className="text-xs text-slate-500 hover:text-slate-700"
                        >
                          Hủy sửa
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Ngân sách (VND)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatMoneyInput(budgetAmountLimit)}
                        onChange={(e) => setBudgetAmountLimit(parseMoneyInput(e.target.value))}
                        className="input-field"
                        placeholder="Ví dụ: 10.000.000"
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" onClick={() => appendMoneyShortcut('000')} className="px-2 py-1 text-xs rounded-md bg-white text-slate-600 border border-slate-200 hover:bg-slate-100">+000</button>
                        <button type="button" onClick={() => appendMoneyShortcut('000000')} className="px-2 py-1 text-xs rounded-md bg-white text-slate-600 border border-slate-200 hover:bg-slate-100">+000.000</button>
                        <button type="button" onClick={() => setBudgetAmountLimit('1000000')} className="px-2 py-1 text-xs rounded-md bg-white text-slate-600 border border-slate-200 hover:bg-slate-100">1.000.000</button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Từ ngày
                        </label>
                        <input
                          type="date"
                          value={budgetStartDate}
                          onChange={(e) => setBudgetStartDate(e.target.value)}
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Đến ngày
                        </label>
                        <input
                          type="date"
                          value={budgetEndDate}
                          onChange={(e) => setBudgetEndDate(e.target.value)}
                          className="input-field"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleSaveBudget}
                        disabled={!budgetAmountLimit || !budgetStartDate || !budgetEndDate || isSubmitting}
                        className="btn-primary flex-1 py-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {editingBudgetId ? 'Cập nhật ngân sách' : 'Thêm ngân sách'}
                      </button>
                      {editingBudgetId && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBudget(editingBudgetId)}
                          className="btn-secondary px-3 py-2 text-sm text-red-600 hover:text-red-700"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {false && (
                <>
                  <div className="border-t border-slate-200 pt-4 mt-4">
                    <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center">
                      <Target className="w-4 h-4 mr-2" />
                      ngân sách
                    </h4>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        ngân sách (VND)
                      </label>
                      <input
                        type="number"
                        value={budgetAmountLimit}
                        onChange={(e) => setBudgetAmountLimit(e.target.value)}
                        className="input-field"
                        placeholder="Để trống để bỏ ngân sách"
                      />
                      <p className="text-xs text-slate-500 mt-1">Để trống nếu không muốn thiết lập ngân sách</p>
                    </div>

                    {budgetAmountLimit && (
                      <div className="grid grid-cols-2 gap-3 mt-3">
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">
                            Ngày bắt đầu
                          </label>
                          <input
                            type="date"
                            required
                            value={budgetStartDate}
                            onChange={(e) => setBudgetStartDate(e.target.value)}
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">
                            Ngày kết thúc
                          </label>
                          <input
                            type="date"
                            required
                            value={budgetEndDate}
                            onChange={(e) => setBudgetEndDate(e.target.value)}
                            className="input-field"
                          />
                        </div>
                      </div>
                    )}

                    {editingBudgetId && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('Bạn có chắc chắn muốn xóa ngân sách này không?')) {
                            handleDeleteBudget(editingBudgetId);
                            setEditingBudgetId(null);
                            setBudgetAmountLimit('');
                            setBudgetStartDate('');
                            setBudgetEndDate('');
                          }
                        }}
                        className="text-sm text-red-600 hover:text-red-800 mt-2"
                      >
                        Xóa ngân sách
                      </button>
                    )}
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditModalOpen(false);
                    setEditingCategory(null);
                    setCategoryBudgets([]);
                    resetBudgetForm();
                  }}
                  className="btn-secondary flex-1"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary flex-1"
                >
                  {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {detailCategory && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={() => {
                setDetailCategory(null);
                setDetailBudgets([]);
                setDetailTransactions([]);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center space-x-4 mb-6 pb-4 border-b border-slate-100">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-md"
                style={{ backgroundColor: detailCategory.color }}
              >
                {getIconComponent(detailCategory.icon)}
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  {detailCategory.name}
                </h3>
                <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  detailCategory.type === 'EXPENSE'
                    ? 'bg-red-50 text-red-600 border border-red-100'
                    : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                }`}>
                  {detailCategory.type === 'EXPENSE' ? 'Danh mục Chi phí' : 'Danh mục Thu nhập'}
                </span>
              </div>
            </div>

            {isDetailLoading ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-3">
                <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm text-slate-500 font-medium">Đang tải dữ liệu chi tiết...</span>
              </div>
            ) : (
              <div className="space-y-6">
                {/* General Stats summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                      {detailCategory.type === 'EXPENSE' ? 'Tổng chi tiêu' : 'Tổng thu nhập'} ({getSelectedPeriodLabel().toLowerCase()})
                    </span>
                    <span className={`text-xl font-bold ${detailCategory.type === 'EXPENSE' ? 'text-red-600' : 'text-emerald-600'}`}>
                      {formatVND(detailCategory.totalSpent || 0)}
                    </span>
                  </div>
                  {detailCategory.type === 'EXPENSE' && (
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                        Ngân sách kỳ này
                      </span>
                      {detailCategory.currentBudget ? (
                        <div>
                          <span className="text-xl font-bold text-slate-800">
                            {formatVND(detailCategory.currentBudget.amountLimit)}
                          </span>
                          <span className="text-xs text-slate-500 block">
                            Hạn mức dùng: {detailCategory.currentBudget.percentUsed}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-slate-500 italic block mt-1">
                          Chưa thiết lập cho kỳ này
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Section: Budgets list (for EXPENSE) */}
                {detailCategory.type === 'EXPENSE' && (
                  <div className="space-y-3">
                    <h4 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                      <Target className="w-4 h-4 text-emerald-600" />
                      Lịch sử ngân sách đã thiết lập
                    </h4>
                    {detailBudgets.length > 0 ? (
                      <div className="border border-slate-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="max-h-[220px] overflow-y-auto">
                          <table className="w-full text-left text-sm border-collapse">
                            <thead className="bg-slate-50 border-b border-slate-100 sticky top-0 z-10">
                              <tr>
                                <th className="px-4 py-2 text-slate-500 font-semibold text-xs uppercase">Thời gian</th>
                                <th className="px-4 py-2 text-slate-500 font-semibold text-xs uppercase text-right">Ngân sách</th>
                                <th className="px-4 py-2 text-slate-500 font-semibold text-xs uppercase text-right">Đã chi</th>
                                <th className="px-4 py-2 text-slate-500 font-semibold text-xs uppercase text-right">Sử dụng</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-slate-100">
                              {detailBudgets.map((item) => {
                                let badgeColor = 'bg-emerald-50 text-emerald-600 border-emerald-100';
                                if (item.percentUsed >= 100) {
                                  badgeColor = 'bg-red-50 text-red-600 border-red-100';
                                } else if (item.percentUsed >= 90) {
                                  badgeColor = 'bg-amber-50 text-amber-600 border-amber-100';
                                }
                                return (
                                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-4 py-3 text-slate-600 text-xs">
                                      {item.startDate} <span className="text-slate-400">→</span> {item.endDate}
                                    </td>
                                    <td className="px-4 py-3 text-right font-semibold text-slate-800 text-xs">
                                      {formatVND(item.amountLimit)}
                                    </td>
                                    <td className="px-4 py-3 text-right text-slate-600 text-xs">
                                      {formatVND(item.amountSpent)}
                                    </td>
                                    <td className="px-4 py-3 text-right text-xs">
                                      <span className={`inline-block px-1.5 py-0.5 rounded border text-[10px] font-bold ${badgeColor}`}>
                                        {item.percentUsed}%
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right text-xs">
                                      <div className="flex justify-end gap-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setDetailCategory(null);
                                            openEditCategory(detailCategory, item);
                                          }}
                                          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-md"
                                          title="Sửa ngân sách"
                                        >
                                          <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteBudget(item.id)}
                                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md"
                                          title="Xóa ngân sách"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-6 bg-slate-50/50 border border-dashed border-slate-200 rounded-xl">
                        <span className="text-sm text-slate-400 italic">Chưa từng thiết lập ngân sách nào.</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Section: Recent Transactions */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="w-1.5 h-4 bg-emerald-500 rounded-full inline-block"></span>
                    Giao dịch gần đây
                  </h4>
                  {detailTransactions.length > 0 ? (
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {detailTransactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100/70 border border-slate-100 rounded-xl transition-all"
                        >
                          <div>
                            <p className="font-semibold text-slate-800 text-xs sm:text-sm">{tx.description}</p>
                            <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <span>Tài khoản: {tx.accountName}</span>
                              <span>•</span>
                              <span>{new Date(tx.transactionDate).toLocaleDateString('vi-VN')}</span>
                            </p>
                          </div>
                          <span className={`font-bold text-sm ${
                            tx.type === 'EXPENSE' ? 'text-red-500' : 'text-emerald-500'
                          }`}>
                            {tx.type === 'EXPENSE' ? '-' : '+'}{formatVND(tx.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 bg-slate-50/50 border border-dashed border-slate-200 rounded-xl">
                      <span className="text-sm text-slate-400 italic">Chưa có giao dịch nào thuộc danh mục này.</span>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            {/* Modal Footer */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setDetailCategory(null);
                  setDetailBudgets([]);
                  setDetailTransactions([]);
                }}
                className="btn-secondary px-5 py-2 text-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
