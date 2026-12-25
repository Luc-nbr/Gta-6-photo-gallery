import Link from "next/link";
import { LoginForm } from "@/components/admin/login-form";
import { site } from "@/lib/site";

export default function LoginPage() {
  return (
    <main className="login">
      <Link href="/" className="brand">
        {site.name}
      </Link>
      <h1>Beheer</h1>
      <LoginForm />
    </main>
  );
}
