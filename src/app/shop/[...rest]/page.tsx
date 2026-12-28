import { notFound } from "next/navigation";

/** Shows the shop's own 404 page for unknown addresses. */
export default function UnknownPage() {
  notFound();
}
