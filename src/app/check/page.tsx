import { redirect } from "next/navigation";

/** The fact checker is the home page; keep old links working. */
export default function CheckPage() {
  redirect("/");
}
