import { redirect } from "next/navigation";
import { endSession } from "@/lib/merchant";

/** Pages cannot delete cookies, so they send a merchant whose ERP session ended here. */
export async function GET() {
  await endSession();
  redirect("/login");
}
