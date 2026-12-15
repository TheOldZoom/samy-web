import { componentType, type ScriptMessage } from "./script-message";

export function exampleMessage({
  title,
  reply,
}: {
  title: string;
  reply: string;
}): ScriptMessage {
  return {
    kind: "cv2",
    body: {
      components: [
        {
          type: componentType.container,
          components: [
            { type: componentType.text, content: `**${title}**` },
            { type: componentType.text, content: reply },
          ],
        },
      ],
    },
  };
}
