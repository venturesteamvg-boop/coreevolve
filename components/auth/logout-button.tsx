import { LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";

export function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm text-[#6B6B6B] transition hover:bg-[#F9F9F9] hover:text-[#242424]"
      >
        <LogOut className="h-4 w-4" />
        Logout
      </button>
    </form>
  );
}
