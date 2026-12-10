import DashboardLayout from "@/layouts/DashboardLayout";
import AvatarForm from "@/screens/Avatars/AvatarForm";

export default function EditAvatarPage() {
    return (
        <DashboardLayout>
            <div className="et-page">
                <AvatarForm mode="edit" />
            </div>
        </DashboardLayout>
    );
}