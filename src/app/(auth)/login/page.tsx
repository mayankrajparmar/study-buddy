import Image from "next/image";
import { LoginForm } from "@/features/auth/components/login-form";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-12">
      <div className="mb-8 flex items-center gap-3">
        <Image
          src="/icons/icon-192.png"
          alt=""
          width={48}
          height={48}
          className="rounded-md"
          priority
        />
        <div>
          <h1 className="font-display text-[30px] leading-[38px] font-extrabold">Study Buddy</h1>
          <p className="text-fg-muted text-sm">The planner that won&apos;t let you skip.</p>
        </div>
      </div>
      <LoginForm />
      <p className="text-fg-muted mt-8 text-sm leading-[22px]">
        No sign-up here: accounts are created by whoever runs this deployment.
      </p>
    </main>
  );
}
