import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div aria-hidden className="pattern-dots absolute inset-0 [mask-image:radial-gradient(circle_at_50%_30%,black,transparent_70%)]" />
      <div aria-hidden className="absolute -top-20 start-[-6rem] size-80 rounded-full bg-brand-200/50 blur-3xl" />
      <div aria-hidden className="absolute -bottom-24 end-[-4rem] size-72 rounded-full bg-saffron-200/50 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="mb-7 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-3xl border border-line bg-surface p-6 shadow-pop sm:p-8">{children}</div>
      </div>
    </div>
  );
}
