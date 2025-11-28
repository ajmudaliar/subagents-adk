import type { FC } from "react";
import type { BlockObjects } from "@botpress/webchat";

const CustomTextRenderer: FC<BlockObjects["custom"]> = (props) => {
  const name = props.name || "";
  const url = props.url || "";

  // Step indicator
  if (url === "step") {
    return (
      <div className="step-message">
        <span className="step-content bpMessageBlocksBubble">{name}</span>
      </div>
    );
  }

  // Fallback
  return null;
};

export default CustomTextRenderer;
