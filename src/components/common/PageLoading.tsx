/** The dashboard's own loading look (light, centred spinner): a fallback while a page loads. */
export default function PageLoading() {
    return (
        <div className="flex h-screen items-center justify-center bg-[#F7F5FA]">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#6A3DB0] border-t-transparent" />
        </div>
    );
}
