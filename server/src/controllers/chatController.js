
import Chat from "../models/Chat.js";
import moderateMessage from "../services/moderationService.js";

// Get chat messages
export const getMessages = async (req, res) => {
  try {
    const messages = await Chat.find({
      matchId: req.params.id,
      status: "APPROVED"
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("userId", "username avatar")
      .lean();

    res.status(200).json({
      success: true,
      count: messages.length,
      messages: messages.reverse()
    });

  } catch (error) {
    console.error("Get chat messages error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to load chat messages."
    });
  }
};

// Send a chat message with AI moderation
export const sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const matchId = req.params.id;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message cannot be empty."
      });
    }

    if (message.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 500 characters."
      });
    }

    // AI moderation
    const moderation = await moderateMessage(message.trim());

    if (!moderation.approved) {
      await Chat.create({
        matchId,
        userId: req.user._id,
        username: req.user.username,
        message: message.trim(),
        status: "BLOCKED"
      });

      return res.status(422).json({
        success: false,
        message: "Your message was blocked by AI moderation.",
        reason: moderation.reason
      });
    }

    // Save approved message
    const chatMessage = await Chat.create({
      matchId,
      userId: req.user._id,
      username: req.user.username,
      message: message.trim(),
      status: "APPROVED"
    });

    return res.status(201).json({
      success: true,
      message: "Message sent successfully!",
      chat: chatMessage
    });

  } catch (error) {
    console.error("Send chat message error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to send message."
    });
  }
};
