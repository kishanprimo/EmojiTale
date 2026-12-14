import { Search as LucideSearch, X } from 'lucide-react';

interface SearchBarProps {
    searchTerm: string;
    setSearchTerm: (value: string) => void;
    placeholder?: string;
    onClick?: () => void;
    showBadge?: boolean;
}

export default function Search({ searchTerm, setSearchTerm, placeholder, onClick, showBadge }: SearchBarProps) {
    return (
        <div
            onClick={onClick}
            className="relative w-full md:w-[350px] lg:w-[300px] xl:w-full mb-0.5"
        >
            <LucideSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />

            <input
                onChange={(e) => setSearchTerm(e.target.value)}
                value={searchTerm}
                placeholder={placeholder}
                className="h-9 w-full rounded-[8px] border border-[var(--color-line)] bg-white pl-9 pr-12 text-[13.5px] text-[var(--color-ink)] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-[border-color,box-shadow] duration-150 placeholder:text-[var(--color-faint)] hover:border-[var(--color-line-strong)] focus:border-[var(--color-plum)] focus:shadow-[0_0_0_3px_rgba(106,61,176,0.15)] focus:outline-none"
            />

            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
                {searchTerm ? (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setSearchTerm('');
                        }}
                        className="text-gray-400 hover-bg-soft rounded-full p-1 transition-colors"
                    >
                        <X size={14} />
                    </button>
                ) : (
                    showBadge && (
                        <div className='bg-brand-secondary text-white rounded-md flex items-center gap-1 px-1 py-0.5 text-[13px] font-medium'>
                            <span>⌘</span>
                            <span>K</span>
                        </div>
                    )
                )}
            </div>
        </div>
    )
}