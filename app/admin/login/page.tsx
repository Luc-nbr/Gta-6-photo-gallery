import { LoginForm } from "@/components/admin/login-form";
import { site } from "@/lib/site";

export default function LoginPage() {
  return (
    <main className="login">
      <h1>
        {site.name} <small>beheer</small>
      </h1>
      <LoginForm />
    </main>
  );
}
