import { SegmentedLinks } from "@/components/app-shell/segmented-links";

// The title row of Chats, like the one of the Noticeboard: the title and, for those who oversee parent chats
// (coordinators, Service Admin), My chats | Parent chats.
export function ChatsTitle({ title = "Chats", oversees }: { title?: string; oversees: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-3 pr-28">
      <h1 className="text-2xl font-medium">{title}</h1>
      {oversees && (
        <SegmentedLinks
          options={[
            { href: "/chats", label: "My chats" },
            { href: "/chats/parents", label: "Parent chats" },
          ]}
        />
      )}
    </div>
  );
}
