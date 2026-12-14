import { MessagingView } from "@/components/messaging/MessagingView";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MessagingView conversationId={id} />;
}
