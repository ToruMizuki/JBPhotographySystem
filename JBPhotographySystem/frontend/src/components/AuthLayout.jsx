import logo from "../assets/JBLogo.png";

export default function AuthLayout({ children }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-sun p-4">
      <div aria-hidden="true" className="pointer-events-none hidden md:block">
        <div className="absolute top-[8%] left-[6%] h-24 w-36 -rotate-6 rounded-[18px] bg-sky" />
        <div className="absolute top-[12%] right-[8%] h-28 w-40 rotate-6 rounded-[18px] bg-blush" />
        <div className="absolute bottom-[10%] left-[10%] h-28 w-40 rotate-3 rounded-[18px] bg-sage" />
        <div className="absolute right-[7%] bottom-[8%] h-24 w-36 -rotate-6 rounded-[18px] bg-tomato" />
      </div>

      <div className="relative grid w-full max-w-[820px] overflow-hidden rounded-[26px] bg-cream shadow-[0_24px_60px_rgba(30,27,24,0.18)] md:grid-cols-[320px_1fr]">
        <div className="flex flex-col items-center justify-center bg-ink px-8 py-8 text-center">
          <img src={logo} alt="JB Photography logo" className="w-32 md:w-52" />
          <div className="mt-5 flex w-full items-center gap-3">
            <span className="h-px flex-1 bg-[#D4A22A]" />
            <span className="h-1.5 w-1.5 rotate-45 bg-[#D4A22A]" />
            <span className="h-px flex-1 bg-[#D4A22A]" />
          </div>
          <p className="mt-3 text-xs font-bold tracking-[0.28em] text-cream uppercase">
            Photography Services
          </p>
        </div>

        <div className="p-6 md:p-9">{children}</div>
      </div>
    </main>
  );
}