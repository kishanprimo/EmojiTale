import DashboardLayout from "@/layouts/DashboardLayout";
import EmojiCategoryForm from "@/screens/EmojiCategories/EmojiCategoryForm";

export default function AddEmojiCategoryPage() {
    return (
        <DashboardLayout>
            <div className="et-page">
                <EmojiCategoryForm mode="add" />
            </div>
        </DashboardLayout>
    );
}
