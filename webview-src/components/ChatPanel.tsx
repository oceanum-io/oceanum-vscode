// Copyright Oceanum Ltd. Apache 2.0
import React, { useEffect, useRef, useState } from "react";
import { vscode } from "../vscode";
import type { ChatMessage, ExtToWebviewMessage, Progress } from "../types";
import {
  type Message,
  inputAfterSend,
  offersChoices,
  responseToMessage,
  withUnplaced,
} from "../responseToMessage";
import { isStaleRunMessage } from "../runMessages";
import { describeProgress } from "../progress";
import { ChatBubble } from "./ChatBubble";

export function ChatPanel(): React.ReactElement {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // What the run is doing now, while it is running; null reads as "Thinking…".
  const [progress, setProgress] = useState<Progress | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [savedInput, setSavedInput] = useState("");
  // The notebook this conversation is pinned to, as the extension reports it:
  // undefined until the conversation starts, null when it has none.
  const [context, setContext] = useState<string | null | undefined>(undefined);
  // False from New chat until the next request; see isStaleRunMessage.
  const acceptRun = useRef(true);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const msg = event.data as ExtToWebviewMessage;
      if (isStaleRunMessage(msg, acceptRun.current)) {
        return;
      }
      if (msg.command === "chat-context") {
        setContext(msg.notebook);
      } else if (msg.command === "chat-status") {
        setProgress(msg.progress);
      } else if (msg.command === "chat-response") {
        // One bubble per round. The run may still be placing, running and
        // observing cells, so this does not end "loading": Stop must stay
        // available until "chat-done".
        setMessages((prev) => [...prev, responseToMessage(msg.response)]);
      } else if (msg.command === "chat-unplaced") {
        setMessages((prev) => withUnplaced(prev, msg.blocks));
      } else if (msg.command === "chat-done") {
        setLoading(false);
        setProgress(null);
      } else if (msg.command === "chat-stopped") {
        // The user pressed Stop. A message, not an error: nothing went wrong.
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: "Stopped." },
        ]);
        setLoading(false);
        setProgress(null);
      } else if (msg.command === "chat-error") {
        setError(msg.message);
        setLoading(false);
        setProgress(null);
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // `text` is a picked choice; a half-typed draft is left in the box.
  const submit = (text = input) => {
    const prompt = text.trim();
    if (!prompt || loading) return;

    const chatHistory: ChatMessage[] = messages.map((m) => ({
      role: m.role,
      content: m.code
        ? `${m.content}\n\`\`\`python\n${m.code}\n\`\`\``
        : m.content,
    }));

    setHistory((h) => [...h, prompt]);
    setHistoryIndex(-1);
    setSavedInput("");
    setInput(inputAfterSend(text, input));
    setError(null);
    setMessages((prev) => [...prev, { role: "user", content: prompt }]);
    setProgress(null);
    setLoading(true);
    acceptRun.current = true;
    vscode.postMessage({ command: "chat-request", prompt, chatHistory });
  };

  // Clear the conversation and start another, pinned to whichever notebook is
  // active now. The extension ends a run in flight without reporting it: its
  // "Stopped." belongs to the conversation being thrown away. The prompt
  // history (up/down arrow) is kept -- it is input recall, not conversation.
  const newChat = () => {
    acceptRun.current = false;
    setMessages([]);
    setInput("");
    setError(null);
    setLoading(false);
    setProgress(null);
    setHistoryIndex(-1);
    setSavedInput("");
    vscode.postMessage({ command: "chat-new" });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
      return;
    }
    if (e.key === "ArrowUp" && history.length > 0) {
      e.preventDefault();
      if (historyIndex === -1) {
        setSavedInput(input);
        setHistoryIndex(history.length - 1);
        setInput(history[history.length - 1]);
      } else if (historyIndex > 0) {
        setHistoryIndex(historyIndex - 1);
        setInput(history[historyIndex - 1]);
      }
      return;
    }
    if (e.key === "ArrowDown" && historyIndex !== -1) {
      e.preventDefault();
      if (historyIndex < history.length - 1) {
        setHistoryIndex(historyIndex + 1);
        setInput(history[historyIndex + 1]);
      } else {
        setHistoryIndex(-1);
        setInput(savedInput);
      }
    }
  };

  return (
    <div className="chat-panel">
      <div className="chat-toolbar">
        <span className="chat-context" title={context ?? undefined}>
          {context === undefined
            ? ""
            : context === null
              ? "No notebook in context"
              : `Context: ${context}`}
        </span>
        <button
          className="chat-new"
          onClick={newChat}
          title="Clear this conversation and start a new one in the notebook in the active tab, or in a new notebook if that tab is not one"
        >
          New chat
        </button>
      </div>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <ChatBubble
            key={i}
            msg={msg}
            onChoose={
              offersChoices(i, messages.length, loading) ? submit : undefined
            }
          />
        ))}
        {loading && (
          <div className="chat-message chat-message--assistant">
            <span className="chat-role">AI</span>
            <span className="chat-loading">{describeProgress(progress)}</span>
          </div>
        )}
        {error && <div className="chat-error">{error}</div>}

        {/* Part of the conversation, not pinned to the bottom of the panel: at
            the top of an empty chat, and just under the latest answer after. */}
        <div className="chat-input-area">
          <textarea
            className="chat-input"
            rows={3}
            placeholder="Ask Oceanum AI… (Enter to send, Shift+Enter for newline)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={loading}
          />
          {loading ? (
            <button
              className="chat-send"
              onClick={() => vscode.postMessage({ command: "chat-stop" })}
              title="Stop the current response"
            >
              Stop
            </button>
          ) : (
            <button
              className="chat-send"
              onClick={() => submit()}
              disabled={!input.trim()}
            >
              Send
            </button>
          )}
        </div>
        {messages.length === 0 && (
          <div className="oceanum-empty">
            Ask Oceanum AI to query and analyse Datamesh data. Answers go into
            this chat&apos;s notebook: the one in the active tab when the chat
            starts, or a new one.
          </div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}
