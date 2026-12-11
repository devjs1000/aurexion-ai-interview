import { useEffect, useMemo, useState } from "react";
import { users, type User } from "./static";

type SortKey = Exclude<keyof User, "id">;
type SortDirection = 1 | -1;

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "role", label: "Role" },
  { key: "dept", label: "Department" },
  { key: "active", label: "Status" },
];

const SORT_KEYS = COLUMNS.map((c) => c.key);

// Read initial state from URL so filters/sort survive reloads and can be shared.
function readParams() {
  const params = new URLSearchParams(window.location.search);
  const sort = params.get("sort") as SortKey | null;
  return {
    search: params.get("q") ?? "",
    showOnlyActive: params.get("active") === "1",
    sortKey: sort && SORT_KEYS.includes(sort) ? sort : ("name" as SortKey),
    direction: (params.get("dir") === "desc" ? -1 : 1) as SortDirection,
  };
}

function compare(a: User, b: User, key: SortKey): number {
  if (key === "active") return Number(a.active) - Number(b.active);
  return a[key].localeCompare(b[key]);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const parts = text.split(new RegExp(`(${escapeRegExp(query)})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === query.toLowerCase() ? (
          <mark key={i}>{part}</mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function App() {
  const [initial] = useState(readParams);
  const [search, setSearch] = useState(initial.search);
  const [showOnlyActive, setShowOnlyActive] = useState(initial.showOnlyActive);
  const [sortConfig, setSortConfig] = useState<{
    key: SortKey;
    direction: SortDirection;
  }>({ key: initial.sortKey, direction: initial.direction });

  // Sync state -> URL (replaceState so typing doesn't spam history).
  useEffect(() => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (showOnlyActive) params.set("active", "1");
    params.set("sort", sortConfig.key);
    params.set("dir", sortConfig.direction === 1 ? "asc" : "desc");
    window.history.replaceState(null, "", `?${params.toString()}`);
  }, [search, showOnlyActive, sortConfig]);

  const handleSort = (key: SortKey) => {
    setSortConfig((prev) => ({
      key,
      // Same column toggles direction; a new column starts ascending.
      direction: prev.key === key ? ((prev.direction * -1) as SortDirection) : 1,
    }));
  };

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users
      .filter((u) => u.name.toLowerCase().includes(query))
      .filter((u) => !showOnlyActive || u.active)
      .sort((a, b) => compare(a, b, sortConfig.key) * sortConfig.direction);
  }, [search, showOnlyActive, sortConfig]);

  return (
    <div>
      <div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search"
          placeholder="search..."
          aria-label="Filter by name"
        />
        <label htmlFor="show-active">Show Only Active</label>
        <input
          type="checkbox"
          id="show-active"
          checked={showOnlyActive}
          onChange={(e) => setShowOnlyActive(e.target.checked)}
        />
      </div>
      <table className="table">
        <thead>
          <tr>
            {COLUMNS.map(({ key, label }) => (
              <th
                key={key}
                onClick={() => handleSort(key)}
                className={`sort ${
                  sortConfig.key === key
                    ? sortConfig.direction === -1
                      ? "sort-down"
                      : "sort-up"
                    : ""
                }`}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visibleUsers.map((user) => (
            <tr key={user.id}>
              <td>
                <Highlight text={user.name} query={search.trim()} />
              </td>
              <td>{user.role}</td>
              <td>{user.dept}</td>
              <td>{user.active ? "Active" : "Inactive"}</td>
            </tr>
          ))}
          {visibleUsers.length === 0 && (
            <tr>
              <td colSpan={COLUMNS.length}>No users found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default App;
