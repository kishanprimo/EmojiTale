import LeftSection from "./LeftSection";
import LoginForm from "./LoginForm";

const LoginPage = () => {
  return (
    <div className="min-h-screen bg-white">
     <div className="flex min-h-screen">
      {/* Left */}
      <div className="hidden border-r border-[var(--color-line)] lg:flex lg:w-[44%] xl:w-[42%]">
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