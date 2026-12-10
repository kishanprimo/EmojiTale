import DashboardLayout from "@/layouts/DashboardLayout";
import StoryCategoryForm from "./StoryCategoryForm";
import { PageHeader } from "@/components/ui/kit";

export default function AddStoryCategory() {
    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader title="Add story category" description="Name the category and give it a picture children will recognise." />
                <StoryCategoryForm />
            </div>
        </DashboardLayout>
    );
}
