import DashboardLayout from "@/layouts/DashboardLayout";
import LanguageForm from "./LanguageForm";
import { PageHeader } from "@/components/ui/kit";

export default function AddLanguage() {
    return (
        <DashboardLayout>
            <div className="et-page">
                <PageHeader title="Add language" description="Pick a language for stories to be read and translated into." />
                <LanguageForm />
            </div>
        </DashboardLayout>
    );
}
