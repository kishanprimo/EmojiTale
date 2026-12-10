import DashboardLayout from "@/layouts/DashboardLayout";
import EmojiCategoryFormUpdate from "@/screens/EmojiCategories/EmojiCategoryFormUpdate";

export default function EditEmojiCategoryPage() {
    return (
        <DashboardLayout>
            <div className="et-page">
                <EmojiCategoryFormUpdate mode="edit" />
            </div>
        </DashboardLayout>
    );
}
