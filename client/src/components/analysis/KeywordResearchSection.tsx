import { useState, useMemo } from "react";
import { Search, ArrowUpDown, TrendingUp, Hash, ChevronLeft, ChevronRight, ExternalLink, Filter, DollarSign } from "lucide-react";

interface NewKeywordData {
  keyword: string;
  cpc: number;
  search_volume: string;
  relative_score: string;
  competition_index: number;
}

interface NewFormatWrapper {
  title: string;
  keyword_list: NewKeywordData[];
}

interface LegacyKeywordData {
  keyword: string;
  searchVolume: number;
  relevancy: number;
  asinRanks: Record<string, number>;
}

interface KeywordResearchSectionProps {
  data: any;
  analyzedAsin?: string;
  marketplace?: string | null;
}

type ScoreFilter = "all" | "Very High" | "High" | "Medium" | "Low";
type SortKey = "keyword" | "search_volume" | "cpc" | "competition_index" | "relative_score";
type SortDir = "asc" | "desc";
type LegacySortKey = "keyword" | "searchVolume" | "relevancy" | string;

const ITEMS_PER_PAGE = 50;

function formatNumber(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toLocaleString("en-US");
}

function formatNumberFull(n: number): string {
  return n.toLocaleString("en-US");
}

function parseSearchVolume(sv: string): number {
  if (!sv) return 0;
  if (sv.startsWith("<")) return 0;
  const parsed = parseInt(sv.replace(/,/g, ""), 10);
  return isNaN(parsed) ? 0 : parsed;
}

function displaySearchVolume(sv: string): string {
  if (!sv) return "—";
  if (sv.startsWith("<")) return sv;
  const parsed = parseInt(sv.replace(/,/g, ""), 10);
  if (isNaN(parsed)) return sv;
  return formatNumberFull(parsed);
}

function getScoreBadge(score: string): { bg: string; text: string } {
  switch (score) {
    case "Very High": return { bg: "bg-green-900/40 border-green-600/30", text: "text-green-400" };
    case "High": return { bg: "bg-blue-900/40 border-blue-600/30", text: "text-blue-400" };
    case "Medium": return { bg: "bg-keplo-accent/40 border-keplo-accent/30", text: "text-keplo-accent" };
    case "Low": return { bg: "bg-surface-low/30", text: "text-on-surface-variant" };
    default: return { bg: "bg-surface-low/30", text: "text-on-surface-variant" };
  }
}

function getAmazonDomain(marketplace?: string | null): string {
  const domains: Record<string, string> = {
    us: "amazon.com", uk: "amazon.co.uk", de: "amazon.de", fr: "amazon.fr",
    it: "amazon.it", es: "amazon.es", ca: "amazon.ca", jp: "amazon.co.jp",
    mx: "amazon.com.mx", in: "amazon.in", au: "amazon.com.au",
  };
  return domains[(marketplace || "us").toLowerCase()] || "amazon.com";
}

function getAmazonUrl(asin: string, marketplace?: string | null): string {
  return `https://www.${getAmazonDomain(marketplace)}/dp/${asin}`;
}

function isNewFormatKeyword(item: any): boolean {
  return (
    item &&
    typeof item.keyword === "string" &&
    typeof item.relative_score === "string" &&
    (typeof item.search_volume === "string" || typeof item.search_volume === "number") &&
    item.impressions === undefined
  );
}

function extractNewKeywords(data: any): { keywords: NewKeywordData[]; titles: string[] } {
  if (!data) return { keywords: [], titles: [] };
  if (Array.isArray(data) && data.length > 0) {
    if (data.some((item: any) => item?.keyword_list !== undefined)) {
      const allKeywords = data.flatMap((item: any) => item.keyword_list || []);
      if (allKeywords.length > 0 && allKeywords.some(isNewFormatKeyword)) {
        const titles = data.map((item: any) => item?.title || "").filter(Boolean);
        const normalized = allKeywords.map((kw: any) => ({
          ...kw,
          search_volume: String(kw.search_volume ?? "0"),
        }));
        return { keywords: normalized, titles };
      }
    }
    if (data.some((item: any) => isNewFormatKeyword(item))) {
      const normalized = data.map((kw: any) => ({
        ...kw,
        search_volume: String(kw.search_volume ?? "0"),
      }));
      return { keywords: normalized as NewKeywordData[], titles: [] };
    }
  }
  return { keywords: [], titles: [] };
}

function extractLegacyKeywords(data: any): LegacyKeywordData[] {
  if (!data) return [];
  if (Array.isArray(data) && data.length > 0) {
    if (data.some((item: any) => item?.asinRanks !== undefined)) return data;
    if (data.some((item: any) => item?.keyword !== undefined && item?.searchVolume !== undefined && item?.relevancy !== undefined)) return data;
    if (data[0]?.data?.keywords) return data[0].data.keywords;
  }
  if (data?.data?.keywords) return data.data.keywords;
  if (data?.keywords) return data.keywords;
  return [];
}

function getCompetitionColor(ci: number): string {
  if (ci >= 0.7) return "text-red-400";
  if (ci >= 0.4) return "text-keplo-accent";
  return "text-green-400";
}

function NewFormatView({ keywords, titles, analyzedAsin, marketplace }: { keywords: NewKeywordData[]; titles: string[]; analyzedAsin?: string; marketplace?: string | null }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [scoreFilter, setScoreFilter] = useState<ScoreFilter>("all");
  const [sortKey, setSortKey] = useState<SortKey>("search_volume");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [currentPage, setCurrentPage] = useState(1);

  const scoreOrder: Record<string, number> = { "Very High": 4, "High": 3, "Medium": 2, "Low": 1 };

  const stats = useMemo(() => {
    const tiers = { "Very High": 0, "High": 0, "Medium": 0, "Low": 0 };
    let totalVol = 0;
    let minCpc = Infinity;
    let maxCpc = -Infinity;
    let cpcCount = 0;

    keywords.forEach((kw) => {
      const tier = kw.relative_score as keyof typeof tiers;
      if (tier in tiers) tiers[tier]++;
      totalVol += parseSearchVolume(String(kw.search_volume));
      if (typeof kw.cpc === "number" && kw.cpc > 0) {
        if (kw.cpc < minCpc) minCpc = kw.cpc;
        if (kw.cpc > maxCpc) maxCpc = kw.cpc;
        cpcCount++;
      }
    });

    return {
      total: keywords.length,
      tiers,
      totalVolume: totalVol,
      minCpc: cpcCount > 0 ? minCpc : 0,
      maxCpc: cpcCount > 0 ? maxCpc : 0,
    };
  }, [keywords]);

  const filteredAndSorted = useMemo(() => {
    let filtered = keywords;
    if (scoreFilter !== "all") {
      filtered = filtered.filter((kw) => kw.relative_score === scoreFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((kw) => kw.keyword.toLowerCase().includes(q));
    }

    return [...filtered].sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;

      if (sortKey === "keyword") {
        aVal = a.keyword.toLowerCase();
        bVal = b.keyword.toLowerCase();
      } else if (sortKey === "relative_score") {
        aVal = scoreOrder[a.relative_score] || 0;
        bVal = scoreOrder[b.relative_score] || 0;
      } else if (sortKey === "search_volume") {
        aVal = parseSearchVolume(String(a.search_volume));
        bVal = parseSearchVolume(String(b.search_volume));
      } else {
        aVal = (a[sortKey] as number) ?? 0;
        bVal = (b[sortKey] as number) ?? 0;
      }

      if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [keywords, searchQuery, scoreFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / ITEMS_PER_PAGE));
  const paginatedData = filteredAndSorted.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "keyword" ? "asc" : "desc");
    }
    setCurrentPage(1);
  };

  const handleFilterChange = (filter: ScoreFilter) => {
    setScoreFilter(filter);
    setCurrentPage(1);
  };

  const SortHeader = ({ label, sortKeyVal, className = "" }: { label: string; sortKeyVal: SortKey; className?: string }) => (
    <th
      className={`px-2 py-3 text-left text-[11px] font-medium uppercase tracking-wider cursor-pointer hover:text-white select-none transition-colors text-on-surface ${className}`}
      onClick={() => handleSort(sortKeyVal)}
    >
      <div className="flex items-center gap-1">
        <span className="whitespace-nowrap">{label}</span>
        <ArrowUpDown className={`w-3 h-3 flex-shrink-0 ${sortKey === sortKeyVal ? "text-[var(--keplo-accent)]" : "text-muted-foreground"}`} />
        {sortKey === sortKeyVal && (
          <span className="text-[var(--keplo-accent)] text-[10px]">{sortDir === "asc" ? "↑" : "↓"}</span>
        )}
      </div>
    </th>
  );

  const filterTabs: { label: string; value: ScoreFilter; count: number }[] = [
    { label: "All", value: "all", count: stats.total },
    { label: "Very High", value: "Very High", count: stats.tiers["Very High"] },
    { label: "High", value: "High", count: stats.tiers["High"] },
    { label: "Medium", value: "Medium", count: stats.tiers["Medium"] },
    { label: "Low", value: "Low", count: stats.tiers["Low"] },
  ];

  return (
    <div className="keplo-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-white text-lg font-semibold flex items-center gap-2">
            <Hash className="w-5 h-5 text-[var(--keplo-accent)]" />
            Keyword Research
          </h3>
          <p className="text-on-surface-variant text-sm mt-1">
            {stats.total} keywords analyzed across market
          </p>
        </div>
      </div>

      {titles.length > 0 && (
        <div className="bg-surface-high/40 rounded-lg px-4 py-3">
          <div className="text-xs text-on-surface-variant uppercase tracking-wider mb-1">Product{titles.length > 1 ? "s" : ""}</div>
          {titles.map((title, idx) => (
            <div key={idx} className="text-white text-sm font-medium">{title}</div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-surface-high/40 rounded-lg p-3">
          <div className="text-[var(--keplo-accent)] text-xl font-bold">{formatNumber(stats.total)}</div>
          <div className="text-on-surface-variant text-xs mt-0.5">Total Keywords</div>
          <div className="flex gap-1.5 mt-2 flex-wrap">
            {(["Very High", "High", "Medium", "Low"] as const).map((tier) => {
              if (stats.tiers[tier] === 0) return null;
              const badge = getScoreBadge(tier);
              return (
                <span key={tier} className={`text-[10px] px-1.5 py-0.5 rounded border ${badge.bg} ${badge.text}`}>
                  {stats.tiers[tier]}
                </span>
              );
            })}
          </div>
        </div>
        <div className="bg-surface-high/40 rounded-lg p-3">
          <div className="text-[var(--keplo-accent)] text-xl font-bold">{formatNumber(stats.totalVolume)}</div>
          <div className="text-on-surface-variant text-xs mt-0.5">Est. Total Search Volume</div>
        </div>
        <div className="bg-surface-high/40 rounded-lg p-3">
          <div className="flex items-center gap-1">
            <DollarSign className="w-4 h-4 text-[var(--keplo-accent)]" />
            <span className="text-[var(--keplo-accent)] text-xl font-bold">
              {stats.minCpc === stats.maxCpc
                ? `$${stats.maxCpc.toFixed(2)}`
                : `$${stats.minCpc.toFixed(2)} – $${stats.maxCpc.toFixed(2)}`}
            </span>
          </div>
          <div className="text-on-surface-variant text-xs mt-0.5">CPC Range</div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex items-center gap-1 flex-wrap">
          <Filter className="w-3.5 h-3.5 text-muted-foreground mr-1" />
          {filterTabs.map((tab) => (
            <button
              key={tab.value}
              onClick={() => handleFilterChange(tab.value)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                scoreFilter === tab.value
                  ? "bg-[var(--keplo-accent)]/20 text-[var(--keplo-accent)] border border-[var(--keplo-accent)]/40"
                  : "bg-surface-low/60 text-on-surface-variant/40 hover:text-white hover:border-surface-bright"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
          <input
            type="text"
            placeholder="Search keywords..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            className="w-full pl-10 pr-4 py-2 bg-surface-low/60 rounded-lg text-white placeholder-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[var(--keplo-accent)]/40 focus:border-[var(--keplo-accent)]/60 transition-all"
          />
        </div>
      </div>

      <div className="overflow-x-auto -mx-6 px-6 sm:-mx-8 sm:px-8">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b/60">
              <SortHeader label="Keyword" sortKeyVal="keyword" className="min-w-[200px]" />
              <SortHeader label="Score" sortKeyVal="relative_score" />
              <SortHeader label="Search Vol" sortKeyVal="search_volume" />
              <SortHeader label="CPC" sortKeyVal="cpc" />
              <SortHeader label="Competition" sortKeyVal="competition_index" />
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-high/40">
            {paginatedData.map((kw, idx) => {
              const scoreBadge = getScoreBadge(kw.relative_score);
              const svDisplay = displaySearchVolume(String(kw.search_volume));

              return (
                <tr
                  key={`${kw.keyword}-${idx}`}
                  className="transition-colors hover:bg-surface-high/30"
                >
                  <td className="px-2 py-2.5 text-white text-sm font-medium max-w-[300px]">
                    <span className="truncate block">{kw.keyword}</span>
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${scoreBadge.bg} ${scoreBadge.text}`}>
                      {kw.relative_score}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 text-on-surface text-sm tabular-nums text-right">
                    {svDisplay}
                  </td>
                  <td className="px-2 py-2.5 text-on-surface text-sm tabular-nums text-right">
                    {typeof kw.cpc === "number" && kw.cpc > 0 ? `$${kw.cpc.toFixed(2)}` : "—"}
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    {typeof kw.competition_index === "number" ? (
                      <span className={`text-sm tabular-nums ${getCompetitionColor(kw.competition_index)}`}>
                        {kw.competition_index.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t/40">
          <p className="text-on-surface-variant text-xs">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredAndSorted.length)} of{" "}
            {filteredAndSorted.length} keywords
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-md bg-surface-low text-on-surface hover:text-white hover:border-surface-bright disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-on-surface text-sm tabular-nums">
              {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-md bg-surface-low text-on-surface hover:text-white hover:border-surface-bright disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function LegacyView({ data, analyzedAsin, marketplace }: { data: LegacyKeywordData[]; analyzedAsin?: string; marketplace?: string | null }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortKey, setSortKey] = useState<LegacySortKey>("searchVolume");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [currentPage, setCurrentPage] = useState(1);

  const allAsins = useMemo(() => {
    const asinSet = new Set<string>();
    data.forEach((kw) => {
      if (kw.asinRanks) Object.keys(kw.asinRanks).forEach((asin) => asinSet.add(asin));
    });
    const asins = Array.from(asinSet);
    if (analyzedAsin) {
      asins.sort((a, b) => {
        if (a === analyzedAsin) return -1;
        if (b === analyzedAsin) return 1;
        return a.localeCompare(b);
      });
    } else {
      asins.sort();
    }
    return asins;
  }, [data, analyzedAsin]);

  const filteredAndSorted = useMemo(() => {
    let filtered = data;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = data.filter((kw) => kw.keyword.toLowerCase().includes(q));
    }
    return [...filtered].sort((a, b) => {
      let aVal: number | string;
      let bVal: number | string;
      if (sortKey === "keyword") { aVal = a.keyword.toLowerCase(); bVal = b.keyword.toLowerCase(); }
      else if (sortKey === "searchVolume") { aVal = a.searchVolume ?? 0; bVal = b.searchVolume ?? 0; }
      else if (sortKey === "relevancy") { aVal = a.relevancy ?? 0; bVal = b.relevancy ?? 0; }
      else { aVal = a.asinRanks?.[sortKey] ?? 9999; bVal = b.asinRanks?.[sortKey] ?? 9999; }
      if (aVal < bVal) return sortDir === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
  }, [data, searchQuery, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / ITEMS_PER_PAGE));
  const paginatedData = filteredAndSorted.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const totalSearchVolume = useMemo(() => data.reduce((sum, kw) => sum + (kw.searchVolume ?? 0), 0), [data]);

  const handleSort = (key: LegacySortKey) => {
    if (sortKey === key) setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir(key === "keyword" ? "asc" : "desc"); }
    setCurrentPage(1);
  };

  function getRankColor(rank: number, isAnalyzed: boolean): string {
    if (rank >= 1 && rank <= 3) return isAnalyzed ? "text-green-300" : "text-green-400";
    if (rank >= 4 && rank <= 10) return isAnalyzed ? "text-keplo-accent" : "text-keplo-accent";
    return isAnalyzed ? "text-on-surface" : "text-on-surface-variant";
  }
  function getRankBg(rank: number, isAnalyzed: boolean): string {
    if (rank >= 1 && rank <= 3) return isAnalyzed ? "bg-green-800/40" : "bg-green-900/30";
    if (rank >= 4 && rank <= 10) return isAnalyzed ? "bg-keplo-accent/30" : "bg-keplo-accent/20";
    return "";
  }

  return (
    <div className="keplo-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-white text-lg font-semibold flex items-center gap-2">
            <Hash className="w-5 h-5 text-[var(--keplo-accent)]" />
            Keyword Research
          </h3>
          <p className="text-on-surface-variant text-sm mt-1">{data.length} keywords analyzed</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-center">
            <div className="text-[var(--keplo-accent)] text-lg font-bold">{formatNumberFull(data.length)}</div>
            <div className="text-on-surface-variant text-xs">Keywords</div>
          </div>
          <div className="w-px h-8 bg-surface-bright" />
          <div className="text-center">
            <div className="text-[var(--keplo-accent)] text-lg font-bold flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              {formatNumberFull(totalSearchVolume)}
            </div>
            <div className="text-on-surface-variant text-xs">Total Search Vol.</div>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
        <input
          type="text"
          placeholder="Search keywords..."
          value={searchQuery}
          onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
          className="w-full pl-10 pr-4 py-2.5 bg-surface-low/60 rounded-lg text-white placeholder-muted-foreground text-sm focus:outline-none focus:ring-2 focus:ring-[var(--keplo-accent)]/40 focus:border-[var(--keplo-accent)]/60 transition-all"
        />
      </div>

      {analyzedAsin && (
        <div className="flex items-center gap-2 text-xs text-on-surface-variant">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-[var(--keplo-accent)]/20 border border-[var(--keplo-accent)]/40" />
            <span>Your product ({analyzedAsin})</span>
          </div>
          <span className="text-muted-foreground">|</span>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-green-900/30 border border-green-700/30" />
            <span>Rank 1-3</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded bg-keplo-accent/20 border border-keplo-accent/30" />
            <span>Rank 4-10</span>
          </div>
        </div>
      )}

      <div className="overflow-x-auto -mx-6 px-6 sm:-mx-8 sm:px-8">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="border-b/60">
              <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:text-white select-none text-on-surface min-w-[200px]" onClick={() => handleSort("keyword")}>
                <div className="flex items-center gap-1"><span>Keyword</span><ArrowUpDown className={`w-3 h-3 ${sortKey === "keyword" ? "text-[var(--keplo-accent)]" : "text-muted-foreground"}`} /></div>
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:text-white select-none text-on-surface" onClick={() => handleSort("searchVolume")}>
                <div className="flex items-center gap-1 justify-center"><span>Search Volume</span><ArrowUpDown className={`w-3 h-3 ${sortKey === "searchVolume" ? "text-[var(--keplo-accent)]" : "text-muted-foreground"}`} /></div>
              </th>
              <th className="px-3 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:text-white select-none text-on-surface" onClick={() => handleSort("relevancy")}>
                <div className="flex items-center gap-1 justify-center"><span>Relevancy</span><ArrowUpDown className={`w-3 h-3 ${sortKey === "relevancy" ? "text-[var(--keplo-accent)]" : "text-muted-foreground"}`} /></div>
              </th>
              {allAsins.map((asin) => {
                const isAnalyzed = asin === analyzedAsin;
                return (
                  <th key={asin} className={`px-3 py-3 text-left text-xs font-medium uppercase tracking-wider cursor-pointer hover:text-white select-none transition-colors ${isAnalyzed ? "text-[var(--keplo-accent)] bg-[var(--keplo-accent)]/10 border-b-2 border-[var(--keplo-accent)]" : "text-on-surface"}`} onClick={() => handleSort(asin)}>
                    <div className="flex items-center gap-1 justify-center">
                      <a href={getAmazonUrl(asin, marketplace)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className={`hover:underline flex items-center gap-1 ${isAnalyzed ? "text-[var(--keplo-accent)]" : "text-on-surface hover:text-white"}`}>
                        <span>{asin}</span><ExternalLink className="w-2.5 h-2.5 opacity-60" />
                      </a>
                      <ArrowUpDown className={`w-3 h-3 ${sortKey === asin ? "text-[var(--keplo-accent)]" : "text-muted-foreground"}`} />
                    </div>
                    {isAnalyzed && <div className="text-[10px] font-normal normal-case tracking-normal text-[var(--keplo-accent)]/70 text-center mt-0.5">Your Product</div>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-high/40">
            {paginatedData.map((kw, idx) => (
              <tr key={`${kw.keyword}-${idx}`} className="hover:bg-surface-high/30 transition-colors">
                <td className="px-3 py-2.5 text-white text-sm font-medium max-w-[300px] truncate">{kw.keyword}</td>
                <td className="px-3 py-2.5 text-on-surface text-sm tabular-nums text-center">{formatNumberFull(kw.searchVolume)}</td>
                <td className="px-3 py-2.5 text-sm text-center">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${kw.relevancy >= 0.8 ? "bg-green-900/30 text-green-400" : kw.relevancy >= 0.5 ? "bg-keplo-accent/20 text-keplo-accent" : "bg-surface-low text-on-surface-variant"}`}>
                    {typeof kw.relevancy === "number" ? (kw.relevancy <= 1 ? `${Math.round(kw.relevancy * 100)}%` : kw.relevancy.toFixed(1)) : kw.relevancy}
                  </span>
                </td>
                {allAsins.map((asin) => {
                  const rank = kw.asinRanks?.[asin];
                  const isAnalyzed = asin === analyzedAsin;
                  return (
                    <td key={asin} className={`px-3 py-2.5 text-sm text-center ${isAnalyzed ? "bg-[var(--keplo-accent)]/5" : ""}`}>
                      {rank != null ? (
                        <span className={`inline-flex items-center justify-center w-8 h-6 rounded text-xs font-semibold ${getRankColor(rank, isAnalyzed)} ${getRankBg(rank, isAnalyzed)} ${isAnalyzed ? "ring-1 ring-[var(--keplo-accent)]/30" : ""}`}>{rank}</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t/40">
          <p className="text-on-surface-variant text-xs">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredAndSorted.length)} of {filteredAndSorted.length} keywords
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-1.5 rounded-md bg-surface-low text-on-surface hover:text-white hover:border-surface-bright disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-on-surface text-sm tabular-nums">{currentPage} / {totalPages}</span>
            <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-1.5 rounded-md bg-surface-low text-on-surface hover:text-white hover:border-surface-bright disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function KeywordResearchSection({ data, analyzedAsin, marketplace }: KeywordResearchSectionProps) {
  if (!data) {
    return (
      <div className="keplo-card">
        <div className="text-center py-12">
          <Hash className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-white text-lg font-medium mb-2">No keyword data available</p>
          <p className="text-on-surface-variant text-sm">Keyword research data will appear here when available.</p>
        </div>
      </div>
    );
  }

  const { keywords: newKeywords, titles } = extractNewKeywords(data);
  if (newKeywords.length > 0) {
    return <NewFormatView keywords={newKeywords} titles={titles} analyzedAsin={analyzedAsin} marketplace={marketplace} />;
  }

  const legacyKeywords = extractLegacyKeywords(data);
  if (legacyKeywords.length > 0) {
    return <LegacyView data={legacyKeywords} analyzedAsin={analyzedAsin} marketplace={marketplace} />;
  }

  return (
    <div className="keplo-card">
      <div className="text-center py-12">
        <Hash className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-white text-lg font-medium mb-2">No keyword data available</p>
        <p className="text-on-surface-variant text-sm">Keyword research data will appear here when available.</p>
      </div>
    </div>
  );
}