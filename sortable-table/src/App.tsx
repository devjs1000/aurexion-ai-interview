import { useMemo, useState, type ChangeEvent } from "react";
import { users } from "./static";

function App() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({
    showOnlyActive: false,
  });
  const [sortConfig, setSortConfig] = useState<{
    key: keyof (typeof users)[0];
    direction: 1 | -1;
  }>({
    key: "name",
    direction: 1,
  });

  const handleCheck = (e: ChangeEvent<HTMLInputElement>) => {
    setFilters((prev) => ({
      ...prev,
      showOnlyActive: e.target.checked,
    }));
  };

  const handleSorting = (key: keyof (typeof users)[0]) => {
    return () => {
      setSortConfig((prev) => {
        return {
          key,
          direction: (prev.direction * -1) as -1 | 1,
        };
      });
    };
  };

  const sortedList = useMemo(() => {
    return users.sort((a, b) => {
      if (sortConfig.key === "name") {
        return a.name.localeCompare(b.name) * sortConfig.direction;
      }
      if (sortConfig.key === "role") {
        return a.role.localeCompare(b.role) * sortConfig.direction;
      }
      if (sortConfig.key === "dept") {
        return a.dept.localeCompare(b.dept) * sortConfig.direction;
      }
      if (sortConfig.key === "active") {
        return (Number(a.active) - Number(b.active)) * sortConfig.direction;
      }
      return 0;
    });
  }, [sortConfig]);

  return (
    <div>
      <div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search"
          placeholder="search..."
        />
        <label htmlFor="show-active">Show Only Active</label>
        <input
          type="checkbox"
          id="show-active"
          checked={filters.showOnlyActive}
          onChange={handleCheck}
        />
      </div>
      <table className="table">
        <tr>
          <th
            onClick={handleSorting("name")}
            className={`sort ${sortConfig.key === "name" ? (sortConfig.direction == -1 ? "sort-down" : "sort-up") : ""}`}
          >
            Name
          </th>
          <th
            onClick={handleSorting("role")}
            className={`sort ${sortConfig.key === "role" ? (sortConfig.direction == -1 ? "sort-down" : "sort-up") : ""}`}
          >
            Role
          </th>
          <th
            onClick={handleSorting("dept")}
            className={`sort ${sortConfig.key === "dept" ? (sortConfig.direction == -1 ? "sort-down" : "sort-up") : ""}`}
          >
            Dept
          </th>
          <th
            onClick={handleSorting("active")}
            className={`sort ${sortConfig.key === "active" ? (sortConfig.direction == -1 ? "sort-down" : "sort-up") : ""}`}
          >
            Active
          </th>
        </tr>
        {users.map((user) => {
          if (!user.name.toLowerCase().includes(search.toLowerCase())) return;
          if (filters.showOnlyActive && !user.active) return;
          return (
            <tr key={user.id}>
              <td>{user.name}</td>
              <td>{user.role}</td>
              <td>{user.dept}</td>
              <td>{user.active ? "Yes" : "No"}</td>
            </tr>
          );
        })}
      </table>
    </div>
  );
}

export default App;
