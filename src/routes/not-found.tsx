import { Link } from "react-router";

import { Angel } from "../components/angel";
import { AsciiBackground } from "../components/ascii/ascii-background";
import { AsciiText } from "../components/ascii/ascii-text";
import { SourceLink } from "../components/source-link";
import { buttonVariants } from "../components/ui/button";

/** For an address that is no page. */
export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-4 overflow-hidden p-4 text-center">
      <AsciiBackground
        // Clear around the angel, as in the link preview.
        className="absolute inset-0 -z-10 mask-[radial-gradient(closest-side,transparent_45%,black)] text-primary/35"
        fontSize={16}
        fps={12}
        speed={0.4}
        variant="topography"
      />
      <SourceLink className="absolute top-1.5 right-2 bg-background" />
      <Angel className="w-[min(100%,70dvh)]" />
      <h1 className="w-full max-w-60">
        <AsciiText
          charset="standard"
          className="text-primary"
          fontSize={6}
          text="404"
        />
      </h1>
      <p>小天使也找不到這個頁面</p>
      <Link className={buttonVariants({ variant: "outline" })} to="/">
        回首頁
      </Link>
    </main>
  );
}
