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
                            className="flex h-9 items-center gap-1 rounded-[10px] border border-[#E8E4EF] bg-white px-3 font-[family-name:var(--font-display)] text-[13.5px] font-medium text-[#221A30] cursor-pointer hover:border-[#C9BFDB]"
                        >
                            {rowsPerPage}
                            <ChevronDown
                                size={16}
                                className={`transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`}
                            />
                        </button>
                        {isDropdownOpen && (
                            <ul className="absolute bottom-full mb-2 left-0 w-[84px] bg-white border border-[#E8E4EF] rounded-xl shadow-lg z-20 overflow-hidden p-1">
                                {rowsPerPageOptions.map((val) => (
                                    <li
                                        key={val}
                                        onClick={() => handleRowsPerPageChange(val)}
                                        className="px-3 py-1.5 rounded-lg text-sm text-[#3E3650] hover:bg-[#F1ECFA] cursor-pointer"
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
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5C566B] hover:bg-white hover:shadow-[0_0_0_1px_#E8E4EF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                        «
                    </button>

                    {/* Previous Page */}
                    <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5C566B] hover:bg-white hover:shadow-[0_0_0_1px_#E8E4EF] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                        ‹
                    </button>

                    {/* Page Numbers - Max 3 */}
                    {getPageNumbers().map((page, index) => (
                        <button
                            key={index}
                            onClick={() => handlePageChange(page)}
                            className={`w-9 h-9 rounded-[10px] font-[family-name:var(--font-display)] text-[13.5px] font-medium tabular-nums flex items-center justify-center transition-colors cursor-pointer ${currentPage === page
                                    ? "bg-[#6A3DB0] text-white"
                                    : "text-[#3E3650] hover:bg-white hover:shadow-[0_0_0_1px_#E8E4EF]"
                                }`}
                        >
                            {page}
                        </button>
                    ))}

                    {/* Next Page */}
                    <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5C566B] hover:bg-white hover:shadow-[0_0_0_1px_#E8E4EF] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                        ›
                    </button>

                    {/* Last Page */}
                    <button
                        onClick={() => handlePageChange(totalPages)}
                        disabled={currentPage === totalPages}
                        className="w-9 h-9 rounded-[10px] flex items-center justify-center text-[#5C566B] hover:bg-white hover:shadow-[0_0_0_1px_#E8E4EF] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                        »
                    </button>
                </div>
            </div>
        </div>
    );
}