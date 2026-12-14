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
            <LucideSearch className="absolute left-4 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[var(--color-muted)]" />

            <input
                onChange={(e) => setSearchTerm(e.target.value)}
                value={searchTerm}
                placeholder={placeholder}
                className="h-[46px] w-full rounded-full border-0 bg-white pl-11 pr-14 text-[14px] text-[var(--color-ink)] shadow-[var(--shadow-card)] transition-shadow duration-150 placeholder:text-[var(--color-faint)] focus:shadow-[var(--shadow-card),0_0_0_2px_var(--color-plum)] focus:outline-none"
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