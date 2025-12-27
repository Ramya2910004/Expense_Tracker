// src/components/DateWiseExpenses.js
import React, { useEffect, useState } from "react";
import axios from "axios";

const DateWiseExpenses = () => {
  const [groupedExpenses, setGroupedExpenses] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("desc"); // default newest first

  useEffect(() => {
    fetchGroupedExpenses();
  }, [categoryFilter, sortOrder]);

  const fetchGroupedExpenses = async () => {
    try {
      let url = "http://localhost:5000/api/expenses/group-by-date";
      const params = [];
      if (categoryFilter) params.push(`category=${categoryFilter}`);
      if (sortOrder) params.push(`sort=${sortOrder}`);
      if (params.length) url += `?${params.join("&")}`;

      const res = await axios.get(url);
      setGroupedExpenses(res.data);
    } catch (err) {
      console.error("Error fetching expenses:", err);
    }
  };

  return (
    <div className="p-4 max-w-3xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Expenses Date-Wise</h2>

      {/* Filters */}
      <div className="mb-4 flex gap-4">
        <div>
          <label className="mr-2">Category:</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border p-1 rounded"
          >
            <option value="">All</option>
            <option value="Food">Food</option>
            <option value="Travel">Travel</option>
            <option value="Shopping">Shopping</option>
          </select>
        </div>

        <div>
          <label className="mr-2">Sort by Date:</label>
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="border p-1 rounded"
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Date-wise Expenses */}
      {groupedExpenses.map((group) => (
        <div key={group._id} className="mb-6 border-b pb-4">
          <h3 className="text-xl font-semibold">
            {group._id} - Total: ₹{group.totalAmount}
          </h3>
          <ul className="mt-2">
            {group.expenses.map((expense) => (
              <li key={expense._id} className="flex justify-between py-1">
                <span>{expense.title} ({expense.category})</span>
                <span>₹{expense.amount}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default DateWiseExpenses;
