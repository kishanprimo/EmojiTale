import LeftSection from "./LeftSection";
import LoginForm from "./LoginForm";

const LoginPage = () => {
  return (
    <div className="min-h-screen bg-[var(--color-page)] lg:p-5">
     <div className="flex min-h-screen gap-[18px] bg-[var(--color-shell)] p-[18px] lg:min-h-[calc(100vh-40px)] lg:rounded-[28px] lg:shadow-[0_30px_80px_-30px_rgba(60,50,35,0.35)]">
      {/* Left */}
      <div className="hidden overflow-hidden rounded-[22px] lg:flex lg:w-[44%] xl:w-[42%]">
        <LeftSection />
      </div>

      {/* Right */}
      <div className="flex flex-1 items-center justify-center px-8 lg:px-10 xl:px-14">
        <LoginForm />
      </div>
     </div>
    </div>
  );
};

export default LoginPage;