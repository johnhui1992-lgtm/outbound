import { OutBoundApp } from "@/components/OutBoundApp";

export default function Home() {
  // Places / photos use server routes only — never pass GOOGLE_MAPS_API_KEY to the client.
  return <OutBoundApp />;
}
