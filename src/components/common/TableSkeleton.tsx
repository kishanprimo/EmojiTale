export default function TableSkeleton({
    rows = 8,
}: {
    rows?: number;
}) {
    return (
        <>
            {Array.from({ length: rows }).map((_, index) => (
                <tr
                    key={index}
                    className="animate-pulse border-b border-[#F2EFF6] h-[68px]"
                >
                    <td className="px-4 py-5">
                        <div className="h-4 w-4 rounded bg-[#EEEAF3]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-[#EEEAF3]" />

                            <div>
                                <div className="h-4 w-28 rounded bg-[#EEEAF3] mb-2" />
                                <div className="h-3 w-40 rounded bg-[#F5F3F8]" />
                            </div>
                        </div>
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-7 w-16 rounded-full bg-[#EEEAF3]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-4 w-36 rounded bg-[#EEEAF3]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-4 w-28 rounded bg-[#EEEAF3]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-4 w-8 rounded bg-[#EEEAF3]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-7 w-14 rounded-full bg-[#EEEAF3]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-4 w-24 rounded bg-[#EEEAF3] mb-2" />
                        <div className="h-3 w-16 rounded bg-[#F5F3F8]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-4 w-24 rounded bg-[#EEEAF3] mb-2" />
                        <div className="h-3 w-16 rounded bg-[#F5F3F8]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-7 w-16 rounded-full bg-[#EEEAF3]" />
                    </td>

                    <td className="px-4 py-5">
                        <div className="h-9 w-9 rounded-lg bg-[#EEEAF3]" />
                    </td>
                </tr>
            ))}
        </>
    );
}