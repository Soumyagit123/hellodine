interface PaginationProps {
    page: number;
    totalPages: number;
    total: number;
    limit: number;
    onPageChange: (nextPage: number) => void;
    onLimitChange?: (nextLimit: number) => void;
    loading?: boolean;
}

export default function Pagination({
    page,
    totalPages,
    total,
    limit,
    onPageChange,
    onLimitChange,
    loading = false,
}: PaginationProps) {
    if (total === 0) return null;

    const start = (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);

    return (
        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "12px 16px",
                borderTop: "1px solid var(--border)",
                fontSize: "0.84rem",
            }}
        >
            <div className="text-muted">
                Showing <strong>{start}</strong>–<strong>{end}</strong> of <strong>{total}</strong>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {onLimitChange && (
                    <select
                        className="select"
                        style={{ padding: "4px 8px", fontSize: "0.8rem", width: "auto" }}
                        value={limit}
                        disabled={loading}
                        onChange={(e) => onLimitChange(Number(e.target.value))}
                        aria-label="Rows per page"
                    >
                        <option value={10}>10 / page</option>
                        <option value={20}>20 / page</option>
                        <option value={50}>50 / page</option>
                    </select>
                )}

                <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                    disabled={loading || page <= 1}
                    onClick={() => onPageChange(page - 1)}
                >
                    ← Prev
                </button>

                <span style={{ fontWeight: 600, fontSize: "0.82rem" }}>
                    Page {page} / {Math.max(1, totalPages)}
                </span>

                <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ padding: "4px 10px", fontSize: "0.8rem" }}
                    disabled={loading || page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                >
                    Next →
                </button>
            </div>
        </div>
    );
}
