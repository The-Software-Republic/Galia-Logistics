import { useState } from "react";
export function usePagination(defaultPageSize = 10) {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(defaultPageSize);
    const [count, setCount] = useState(0);
    const totalPages = Math.max(1, Math.ceil(count / pageSize));
    const startItem = count === 0 ? 0 : (page - 1) * pageSize + 1;
    const endItem = Math.min(page * pageSize, count);
    const pageNumbers = [];
    if (totalPages <= 7) {
        for (let i = 1; i <= totalPages; i++)
            pageNumbers.push(i);
    }
    else {
        pageNumbers.push(1);
        if (page > 3)
            pageNumbers.push("ellipsis");
        for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
            pageNumbers.push(i);
        }
        if (page < totalPages - 2)
            pageNumbers.push("ellipsis");
        pageNumbers.push(totalPages);
    }
    return { page, pageSize, count, totalPages, startItem, endItem, pageNumbers, setPage, setPageSize, setCount };
}
