import React, { useRef, useState, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    rowsPerPage: number;
    onPageChange: (page: number) => void;
    onRowsPerPageChange: (rows: number) => void;
    rowsPerPageOptions?: number[];
    showRowsPerPage?: boolean;
    showPageInfo?: boolean;
    className?: string;
}

export default function Pagination({
    currentPage,
    totalPages,
    rowsPerPage,
    onPageChange,
    onRowsPerPageChange,
    rowsPerPageOptions = [5, 10, 20, 50],
    showRowsPerPage = true,
    showPageInfo = true,
    className = '',
}: PaginationProps) {
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handlePageChange = (page: number) => {
        if (page >= 1 && page <= totalPages) {
            onPageChange(page);
        }
    };

    const handleRowsPerPageChange = (rows: number) => {
        onRowsPerPageChange(rows);
        setIsDropdownOpen(false);
    };

    // Generate page numbers - max 3 pages visible
    const getPageNumbers = () => {
        const pages: number[] = [];

        if (totalPages <= 3) {
            // Show all pages if total pages are 3 or less
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            if (currentPage === 1) {
                // On first page: show 1, 2, 3
                pages.push(1, 2, 3);
            } else if (currentPage === totalPages) {
                // On last page: show total-2, total-1, total
                pages.push(totalPages - 2, totalPages - 1, totalPages);
            } else {
                // In middle: show current-1, current, current+1
                pages.push(currentPage - 1, currentPage, currentPage + 1);
            }
        }

        return pages;
    };

    return (
        <div className={`flex flex-col md:flex-row items-center justify-between gap-4 ${className}`}>
            {/* Rows Per Page */}
            {showRowsPerPage && (
                <div className="flex items-center gap-2 px-1 h-[40px]">
                    <span className="text-[14px] text-[#6C6580] whitespace-nowrap">
                        Rows per page
                    </span>
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                            className="flex h-9 cursor-pointer items-center gap-1 rounded-full bg-white px-3 text-[13.5px] font-semibold text-[var(--color-ink)] shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)]"
                        >
                            {rowsPerPage}
                            <ChevronDown
                                size={16}
                                className={`transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`}
                            />
                        </button>
                        {isDropdownOpen && (
                            <ul className="absolute bottom-full left-0 z-20 mb-2 w-[84px] overflow-hidden rounded-[14px] bg-white p-1 shadow-[var(--shadow-pop)]">
                                {rowsPerPageOptions.map((val) => (
                                    <li
                                        key={val}
                                        onClick={() => handleRowsPerPageChange(val)}
                                        className="cursor-pointer rounded-[9px] px-3 py-1.5 text-sm tabular-nums text-[var(--color-ink-2)] hover:bg-[var(--color-tile)]"
                                    >
                                        {val}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            )}

            {/* Pagination Controls */}
            <div className="flex items-center gap-4">
                {showPageInfo && (
                    <p className="text-[14px] text-[#6C6580] whitespace-nowrap tabular-nums">
                        Page {currentPage} of {totalPages}
                    </p>
                )}

                <div className="flex items-center gap-1">
                    {/* First Page */}
                    <button
                        onClick={() => handlePageChange(1)}
                        disabled={currentPage === 1}
                        className="et-page-btn"
                    >
                        «
                    </button>

                    {/* Previous Page */}
                    <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="et-page-btn"
                    >
                        ‹
                    </button>

                    {/* Page Numbers - Max 3 */}
                    {getPageNumbers().map((page, index) => (
                        <button
                            key={index}
                            onClick={() => handlePageChange(page)}
                            className="et-page-btn"
                            aria-current={currentPage === page ? "page" : undefined}
                        >
                            {page}
                        </button>
                    ))}

                    {/* Next Page */}
                    <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="et-page-btn"
                    >
                        ›
                    </button>

                    {/* Last Page */}
                    <button
                        onClick={() => handlePageChange(totalPages)}
                        disabled={currentPage === totalPages}
                        className="et-page-btn"
                    >
                        »
                    </button>
                </div>
            </div>
        </div>
    );
}