import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@react-astronomical/ui/components/button";
import { Input } from "@react-astronomical/ui/components/input";
import { Label } from "@react-astronomical/ui/components/label";
import type { TFunction } from "i18next";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import z from "zod";

import { useLocale } from "@/hooks/use-locale";
import { authClient } from "@/lib/auth-client";

import Loader from "./loader";

function createSignInSchema(t: TFunction<"login">) {
  return z.object({
    email: z.email(t("validation.emailInvalid")),
    password: z.string().min(8, t("validation.passwordMin")),
  });
}

export default function SignInForm({ onSwitchToSignUp }: { onSwitchToSignUp: () => void }) {
  const { t } = useTranslation("login");
  const { toLocalizedPath } = useLocale();
  const navigate = useNavigate();
  const { isPending, refetch } = authClient.useSession();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createSignInSchema(t)),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = handleSubmit(async (value) => {
    await authClient.signIn.email(
      {
        email: value.email,
        password: value.password,
      },
      {
        onSuccess: async () => {
          await refetch();
          navigate(toLocalizedPath("/dashboard"));
          toast.success(t("signIn.success"));
        },
        onError: (error) => {
          toast.error(error.error.message || error.error.statusText);
        },
      },
    );
  });

  if (isPending) {
    return <Loader />;
  }

  return (
    <div className="mx-auto w-full mt-10 max-w-md p-6">
      <h1 className="mb-6 text-center text-3xl font-bold">{t("signIn.title")}</h1>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">{t("field.email")}</Label>
          <Input id="email" type="email" aria-invalid={!!errors.email} {...register("email")} />
          {errors.email && <p className="text-red-500">{errors.email.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">{t("field.password")}</Label>
          <Input
            id="password"
            type="password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          {errors.password && <p className="text-red-500">{errors.password.message}</p>}
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? t("submitting") : t("signIn.submit")}
        </Button>
      </form>

      <div className="mt-4 text-center">
        <Button
          variant="link"
          onClick={onSwitchToSignUp}
          className="text-indigo-600 hover:text-indigo-800"
        >
          {t("signIn.switchToSignUp")}
        </Button>
      </div>
    </div>
  );
}
