import { StreamClient } from "@stream-io/node-sdk";

export async function isCallParticipant(callId: string, userId: string): Promise<boolean> {
  const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY;
  const secret = process.env.STREAM_SECRET_KEY;
  if (!apiKey || !secret) {
    console.error("[code-execution] Stream credentials are missing; cannot verify call participants");
    return false;
  }

  try {
    const client = new StreamClient(apiKey, secret);
    const { call, members } = await client.video.call("default", callId).get({ members_limit: 100 });
    return (
      call.created_by.id === userId ||
      members.some((member) => member.user_id === userId) ||
      Boolean(call.session?.participants.some((participant) => participant.user.id === userId))
    );
  } catch (error) {
    console.error("[code-execution] Failed to look up call participants", error);
    return false;
  }
}
