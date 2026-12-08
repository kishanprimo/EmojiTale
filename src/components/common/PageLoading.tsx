/** The dashboard's own loading look (light, centred spinner): a fallback while a page loads. */
export default function PageLoading() {
    return (
        <div className="flex h-screen items-center justify-center bg-[#F8FAFC]">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#2563EB] border-t-transparent" />
        </div>
    );
}
