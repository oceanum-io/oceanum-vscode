// Copyright Oceanum Ltd. Apache 2.0
import React from "react";
import type { Message } from "../responseToMessage";

/**
 * One message in the chat. An answer's blocks are in the notebook, so the
 * bubble shows its text and, under it, only the blocks that did not get there.
 * The answer's code is on the message for the chat history, not for showing:
 * showing it put every block in front of the user twice.
 *
 * `onChoose` is given only to the latest message of an idle chat, so a question
 * already answered offers nothing to click.
 */
export function ChatBubble({
  msg,
  onChoose,
}: {
  msg: Message;
  onChoose?: (prompt: string) => void;
}): React.ReactElement {
  return (
    <div className={`chat-message chat-message--${msg.role}`}>
      <span className="chat-role">{msg.role === "user" ? "You" : "AI"}</span>
      <pre className="chat-content">{msg.content}</pre>
      {msg.unplaced && <pre className="chat-code">{msg.unplaced}</pre>}
      {onChoose && !!msg.choices?.length && (
        <div
          className="chat-choices"
          role="group"
          aria-label="Suggested replies"
        >
          {msg.choices.map((choice) => (
            <button
              key={choice}
              className="chat-choice"
              onClick={() => onChoose(choice)}
            >
              {choice}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
