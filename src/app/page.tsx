"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Loader2 } from "lucide-react";

type SearchResult = {
  id: string;
  title: string;
  description: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  estimatedMinutes: number;
  enrollmentCount: number;
};

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isStartingWorkflow, setIsStartingWorkflow] = useState(false);

  const handleSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    setHasSearched(true);

    try {
      const res = await fetch(
        `/api/curricula/search?q=${encodeURIComponent(searchQuery)}`
      );
      const results = await res.json();
      setSearchResults(results);
    } catch (error) {
      console.error("Search error:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounced search on input change
  useEffect(() => {
    if (!query.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    const timer = setTimeout(() => {
      handleSearch(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, handleSearch]);

  const handleGenerate = async () => {
    if (!query.trim() || isStartingWorkflow) return;

    setIsStartingWorkflow(true);

    try {
      const res = await fetch("/api/curriculum/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: query }),
      });

      if (!res.ok) {
        throw new Error("Failed to start workflow");
      }

      const { id } = await res.json();
      router.push(`/curriculum/${id}`);
    } catch (error) {
      console.error("Failed to start curriculum generation:", error);
      setIsStartingWorkflow(false);
    }
  };

  const showDropdown = query.trim() && (hasSearched || isSearching);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-24">
      <div className="w-full max-w-xl">
        {/* Header */}
        <h1 className="text-3xl font-serif text-center mb-12 text-text-primary">
          What do you want to learn?
        </h1>

        {/* Search Input with Dropdown */}
        <div className="relative">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-tertiary" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., bread baking, quantum physics, JavaScript..."
              className={`w-full pl-12 pr-4 py-4 bg-surface border border-border text-text-primary placeholder:text-text-tertiary focus:outline-none focus:border-accent transition-colors ${
                showDropdown ? "rounded-t border-b-0" : "rounded"
              }`}
            />
          </div>

          {/* Dropdown */}
          {showDropdown && (
            <div className="absolute left-0 right-0 bg-surface border border-border border-t-0 rounded-b shadow-lg z-10 max-h-96 overflow-y-auto">
              {isSearching ? (
                <div className="px-4 py-3 text-sm text-text-tertiary">
                  Searching...
                </div>
              ) : (
                <>
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      onClick={() => router.push(`/curriculum/${result.id}`)}
                      className="w-full text-left px-4 py-3 hover:bg-border/30 transition-colors border-b border-border last:border-b-0"
                    >
                      <div className="font-medium text-text-primary text-sm">
                        {result.title}
                      </div>
                      <div className="text-xs text-text-tertiary mt-0.5">
                        {result.difficulty} · {Math.round(result.estimatedMinutes / 60)}h · {result.enrollmentCount} enrolled
                      </div>
                    </button>
                  ))}

                  {/* Generate option */}
                  <button
                    onClick={handleGenerate}
                    disabled={isStartingWorkflow}
                    className="w-full text-left px-4 py-3 hover:bg-border/30 transition-colors flex items-center gap-2 disabled:opacity-50"
                  >
                    {isStartingWorkflow ? (
                      <Loader2 className="w-4 h-4 text-text-tertiary animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4 text-text-tertiary" />
                    )}
                    <span className="text-sm text-text-secondary">
                      {isStartingWorkflow ? (
                        "Starting..."
                      ) : (
                        <>Generate fresh curriculum for "<span className="text-text-primary">{query}</span>"</>
                      )}
                    </span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
