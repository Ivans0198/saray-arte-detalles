import "../styles/pagination.css";
import { Link } from "react-router";
import { pageNumbers } from "../lib/store-query";

interface PaginationProps {
  page: number;
  pageCount: number;
  /** La dirección de cada página. */
  pathTo: (page: number) => string;
}

export function Pagination({ page, pageCount, pathTo }: PaginationProps) {
  if (pageCount === 1) return null;
  return (
    <nav aria-label="Páginas" className="pagination">
      <ul>
        {pageNumbers(page, pageCount).map((number, index) => (
          // Puede haber dos huecos, uno a cada lado.
          <li key={number ?? `hueco-${index}`}>
            {number === null ? (
              <span>…</span>
            ) : (
              <Link
                to={pathTo(number)}
                aria-label={`Página ${number}`}
                aria-current={number === page ? "page" : undefined}
              >
                {number}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
