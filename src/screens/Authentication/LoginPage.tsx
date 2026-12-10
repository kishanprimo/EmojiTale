import LeftSection from "./LeftSection";
import LoginForm from "./LoginForm";

const LoginPage = () => {
  return (
    <div className="flex min-h-screen bg-[#F7F5FA]">
      {/* Left */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[42%]">
        <LeftSection />
      </div>

      {/* Right */}
      <div className="flex flex-1 items-center justify-center px-8 lg:px-10 xl:px-14">
        <LoginForm />
      </div>
    </div>
  );
};

export default LoginPage;