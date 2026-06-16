import { Button } from "@/components/ui/button";
import { signInWithFacebook, signInWithGoogle } from "@/app/actions/auth";
import { RiFacebookFill, RiGoogleFill } from "@remixicon/react";

function Component({ next = "/home" }: { next?: string }) {
  const buttonClassName =
    "bg-white/90 text-black shadow-[0_2px_6px_rgba(0,0,0,0.18)] hover:bg-white";

  return (
    <div className="inline-flex flex-wrap gap-2">
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <Button
          type="submit"
          variant="outline"
          aria-label="Sign in with Google"
          size="icon"
          className={buttonClassName}
        >
          <RiGoogleFill size={16} aria-hidden="true" />
        </Button>
      </form>
      <form action={signInWithFacebook}>
        <input type="hidden" name="next" value={next} />
        <Button
          type="submit"
          variant="outline"
          aria-label="Sign in with Facebook"
          size="icon"
          className={buttonClassName}
        >
          <RiFacebookFill size={16} aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}

export { Component };
