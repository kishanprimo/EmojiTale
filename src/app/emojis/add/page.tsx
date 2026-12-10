import DashboardLayout from "@/layouts/DashboardLayout";
import EmojiForm from "@/screens/Emojis/EmojiForm";

export default function AddEmojiPage() {
    return (
        <DashboardLayout>
            <div className="et-page">
                <EmojiForm mode="add" />
            </div>
        </DashboardLayout>
    );
}
