"use client";

interface TableBlockProps {
  title?: string;
  headers?: string[];
  rows?: string[][];
}

export function TableBlock({ title, headers, rows }: TableBlockProps) {
  // Guard against partial data during streaming
  if (!headers?.length || !rows?.length) {
    return (
      <div className="bg-surface border border-border rounded p-5">
        <p className="text-xs uppercase tracking-wide text-text-tertiary">Loading table...</p>
      </div>
    );
  }

  return (
    <div className="bg-surface border border-border rounded p-5">
      {title && <p className="text-xs uppercase tracking-wide text-text-tertiary mb-3">{title}</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {headers.map((header, i) => (
                <th
                  key={i}
                  className="text-left py-2 px-3 font-semibold text-text-primary"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-border last:border-b-0">
                {row?.map((cell, j) => (
                  <td key={j} className="py-2 px-3 text-text-secondary font-serif">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
