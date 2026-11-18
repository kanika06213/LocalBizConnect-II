import React from "react";

const CATEGORIES = [
  { name: "All", label: "All Sectors", icon: "🏢", color: "from-blue-500 to-indigo-600" },
  { name: "Food", label: "Food & Dining", icon: "🍔", color: "from-orange-500 to-amber-600" },
  { name: "Medicine", label: "Medicine & Health", icon: "💊", color: "from-emerald-500 to-teal-600" },
  { name: "Carpenter", label: "Carpentry & Woodwork", icon: "🪚", color: "from-amber-600 to-yellow-700" },
  { name: "Plumber", label: "Plumbing & Drainage", icon: "🔧", color: "from-cyan-500 to-blue-600" },
  { name: "Electrician", label: "Electrical & Care", icon: "⚡", color: "from-yellow-400 to-amber-500" },
  { name: "Grocery", label: "Grocery & Mart", icon: "🛒", color: "from-lime-500 to-emerald-600" }
];

export const CategorySection = ({ selectedCategory = "All", onSelectCategory }) => {
  return (
    <div className="py-6">
      <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIES.map((cat) => {
          const isSelected = selectedCategory.toLowerCase() === cat.name.toLowerCase();
          return (
            <button
              key={cat.name}
              onClick={() => onSelectCategory(cat.name)}
              className={`flex items-center space-x-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-150 flex-shrink-0 ${
                isSelected
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20 scale-105"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300"
              }`}
            >
              <span className="text-base">{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
