
import { useState, useEffect, useRef } from "react";
import { Send, MessageCircle, RefreshCw } from "lucide-react";
import API from "../services/api";

function Chat({ matchId = "demo" }) {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);

  const fetchMessages = async () => {
    try {
      setError("");

      const response = await API.get(`/chat/${matchId}`);

      setMessages(response.data.messages || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load chat messages."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();

    const interval = setInterval(fetchMessages, 5000);

    return () => clearInterval(interval);
  }, [matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();

    if (!message.trim() || sending) return;

    try {
      setSending(true);
      setError("");

      await API.post(`/chat/${matchId}`, {
        message: message.trim()
      });

      setMessage("");

      await fetchMessages();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to send your message."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden">

      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="bg-green-500/10 p-3 rounded-xl">
            <MessageCircle className="text-green-400" size={22} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-white">
              Fan Chat
            </h2>
            <p className="text-xs text-slate-400">
              Chat with cricket fans
            </p>
          </div>
        </div>

        <button
          onClick={fetchMessages}
          disabled={loading}
          aria-label="Refresh messages"
          className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="h-80 overflow-y-auto p-4 space-y-4">

        {loading && (
          <p className="text-center text-slate-400">
            Loading messages...
          </p>
        )}

        {!loading && messages.length === 0 && (
          <p className="text-center text-slate-400 py-10">
            No messages yet. Start the conversation!
          </p>
        )}

        {messages.map((chat, index) => (
          <div
            key={chat._id || index}
            className="bg-slate-800 rounded-xl p-3"
          >
            <div className="flex justify-between gap-3 mb-2">
              <span className="text-green-400 font-semibold text-sm">
                {chat.username || chat.userId?.username || "Fan"}
              </span>

              <span className="text-xs text-slate-500">
                {chat.createdAt
                  ? new Date(chat.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit"
                    })
                  : ""}
              </span>
            </div>

            <p className="text-slate-200 text-sm break-words">
              {chat.message}
            </p>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      {/* Error */}
      {error && (
        <p role="alert" className="text-red-400 text-sm px-4">
          {error}
        </p>
      )}

      {/* Message input */}
      <form
        onSubmit={sendMessage}
        className="flex gap-2 p-4 border-t border-slate-700"
      >
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type your message..."
          maxLength={500}
          aria-label="Chat message"
          className="flex-1 min-w-0 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:border-green-500"
        />

        <button
          type="submit"
          disabled={sending || !message.trim()}
          aria-label="Send message"
          className="bg-green-500 hover:bg-green-600 text-white px-4 rounded-xl disabled:opacity-50"
        >
          <Send size={20} />
        </button>
      </form>

      <p className="text-xs text-slate-500 px-4 pb-3">
        Maximum 500 characters per message.
      </p>
    </div>
  );
}

export default Chat;
