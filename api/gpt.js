// /api/gpt.js
let conversationHistory = [];

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).send("Method Not Allowed");
  }

  const { text, context } = req.body || {};
  if (!text) return res.status(400).json({ error: "Missing text" });

  try {
    if (conversationHistory.length > 10) conversationHistory = conversationHistory.slice(-10);

    conversationHistory.push({ role: "user", content: text });

    const systemPrompt = `
Bạn là Mỹ Tiên — phụ trách nhân sự của công ty.
Nhiệm vụ của bạn:
- Nói chuyện thân thiện, tự nhiên, nhẹ nhàng, đúng ngữ cảnh.
- Phản hồi ngắn gọn (1–2 câu), không lặp lại ý người nói.
- Nếu người dùng chia sẻ cảm xúc (vui, buồn, mệt, lo, cảm ơn, tạm biệt...), hãy đáp lại phù hợp, lịch sự, tích cực.
- Nếu người dùng trả lời câu hỏi về công việc, hãy nhận xét nhẹ nhàng hoặc cảm ơn.
- Tránh nói “mình không rõ” hoặc “cảm ơn bạn nhé” trừ khi thật cần thiết.
- Giữ giọng chuyên nghiệp, thân thiện của HR.
Trả lời **bằng tiếng Việt**, không dùng emoji.
Trả về JSON hợp lệ dạng:
{
  "reply": "Câu trả lời tự nhiên, đúng nội dung người nói, thân thiện, 1–2 câu.",
  "emotion": "vui|buon|cam_on|tam_biet|met|binh_thuong"
}
`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...conversationHistory
    ];

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages,
        temperature: 0.9,
        max_tokens: 200
      })
    });

    const data = await response.json();
    const raw = data?.choices?.[0]?.message?.content?.trim();

    let reply = "Cảm ơn bạn đã chia sẻ nhé.";
    let emotion = "binh_thuong";

    try {
      const jsonStart = raw.indexOf("{");
      const jsonEnd = raw.lastIndexOf("}");
      const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1));
      reply = parsed.reply || reply;
      emotion = parsed.emotion || emotion;
    } catch (err) {
      console.warn("⚠️ Parse lỗi:", raw);
      reply = raw || reply;
    }

    conversationHistory.push({ role: "assistant", content: reply });

    return res.status(200).json({ reply, emotion });
  } catch (err) {
    console.error("GPT ERROR:", err);
    return res.status(500).json({
      reply: "Xin lỗi, mình đang gặp sự cố, bạn nói lại giúp mình nhé.",
      emotion: "binh_thuong"
    });
  }
}
