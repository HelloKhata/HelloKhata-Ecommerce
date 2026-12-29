import type { ReactNode } from "react";
import { Header } from "@/components/platform/header";

/** Pages that are not about one shop. Those of a shop have its link in the header. */
export default function ListLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header isWide />
      <main>{children}</main>
    </>
  );
}
