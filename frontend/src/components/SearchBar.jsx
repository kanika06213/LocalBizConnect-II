import React, { useState } from "react";
import { Search, MapPin, Filter } from "lucide-react";

export const SearchBar = ({ onSearch, initialValues = {} }) => {
  const [searchTerm, setSearchTerm] = useState(initialValues.search || "");
  const [category, setCategory] = useState(initialValues.category || "All");
  const [city, setCity] = useState(initialValues.city || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch({ search: searchTerm, category, city });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-md flex flex-col md:flex-row items-stretch md:items-center gap-2 max-w-4xl mx-auto"
    >
      {/* Search Input */}
      <div className="flex-1 flex items-center space-x-2 px-3 py-2 bg-slate-50 md:bg-transparent rounded-xl border md:border-none border-slate-200">
        <Search className="w-5 h-5 text-slate-400 flex-shrink-0" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search businesses, plumbers, cafe, clinic..."
          className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
        />
      </div>

      <div className="hidden md:block w-px h-8 bg-slate-200"></div>

      {/* Category Dropdown */}
      <div className="flex items-center space-x-2 px-3 py-2 bg-slate-50 md:bg-transparent rounded-xl border md:border-none border-slate-200">
        <Filter className="w-4 h-4 text-slate-400 flex-shrink-0" />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-transparent text-sm text-slate-700 font-semibold focus:outline-none cursor-pointer"
        >
          <option value="All">All Categories</option>
          <option value="Food">Food (Restaurants, Cafes)</option>
          <option value="Medicine">Medicine (Pharmacies)</option>
          <option value="Carpenter">Carpenter (Woodwork)</option>
          <option value="Plumber">Plumber (Piping)</option>
          <option value="Electrician">Electrician (Wiring)</option>
          <option value="Grocery">Grocery (Daily Needs)</option>
        </select>
      </div>

      <div className="hidden md:block w-px h-8 bg-slate-200"></div>

      {/* City Input */}
      <div className="flex items-center space-x-2 px-3 py-2 bg-slate-50 md:bg-transparent rounded-xl border md:border-none border-slate-200">
        <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City / Area"
          className="w-28 md:w-32 bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none font-medium"
        />
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-sm hover:shadow transition flex items-center justify-center space-x-1.5"
      >
        <Search className="w-4 h-4" />
        <span>Search</span>
      </button>
    </form>
  );
};
