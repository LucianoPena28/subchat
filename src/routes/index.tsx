import { createFileRoute } from "@tanstack/react-router";
import { SubChatApp } from "@/components/subchat/SubChatApp";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "SubChat — Your LAN workspace" },
      {
        name: "description",
        content:
          "Chat, share notes and files, and coordinate your local team in one fast workspace.",
      },
      { property: "og:title", content: "SubChat — Your LAN workspace" },
      {
        property: "og:description",
        content:
          "Chat, share notes and files, and coordinate your local team in one fast workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return <SubChatApp />;
}
