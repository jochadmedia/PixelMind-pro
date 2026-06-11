
import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    // Initialize with direct process.env.API_KEY as per guidelines
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  }

  async analyzeMedia(
    base64Data: string, 
    mimeType: string, 
    prompt: string,
    model: string = 'gemini-2.5-flash', // Default fallback model
    isIndieMode: boolean = false
  ): Promise<string> {
    try {
      const indieConstraint = isIndieMode ? `
      🔥 CRITICAL BUDGET HACKER CONSTRAINT: The user is an INDIE FILMMAKER on a micro-budget. You MUST re-engineer this exact lighting setup using ONLY affordable prosumer gear (e.g., LED panels, practical bulbs, bounce boards, negative fill, windows/sunlight). DO NOT suggest 18K HMIs, expensive Arri SkyPanels, or massive grip trucks. Maintain the same cinematic look, contrast, and mood, but "hack" the gear. Be specific about the cheap gear in the 'equipment' field.` : "";

      // Append cinematic instructions to prompt to extract lighting blueprints
      const cinematicPrompt = `${prompt}
      ${indieConstraint}
      Additionally, you MUST reverse-engineer the technical setup and output a JSON block at the very end of your response inside a \`\`\`json ... \`\`\` block with this EXACT structure (do not skip fields):
      {
        "lights": [
          {
            "type": "key" | "fill" | "rim" | "ambient",
            "angle": 0-360,
            "distance": 1-10,
            "intensity": 0-100,
            "colorTemp": 3200 (warm) or 5600 (daylight) or similar,
            "equipment": "Aputure 300d / Window Sunlight / Bedsheet Bounce (example)"
          }
        ],
        "camera": {
          "angle": "low" | "eye-level" | "high" | "overhead" | "dutch",
          "focalLength": "35mm" (or similar),
          "lensType": "anamorphic" | "spherical" | "prime" | "zoom",
          "shotSize": "ecu" | "cu" | "mcu" | "ms" | "mws" | "ws" | "els"
        },
        "aiParameters": {
          "midjourneyPrompt": "Midjourney v6 prompt...",
          "styleSeed": "10-digit number",
          "runwayMotion": {
            "pan": -10 to 10,
            "tilt": -10 to 10,
            "zoom": -10 to 10,
            "roll": -10 to 10
          }
        }
      }`;

      // If we have a valid Gemini API key, call the official Google GenAI SDK directly
      const geminiKey = process.env.API_KEY || "";
      if (geminiKey && geminiKey !== "dummy_key") {
        try {
          const response = await this.ai.models.generateContent({
            model: model,
            contents: [
              cinematicPrompt,
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data
                }
              }
            ]
          });
          return response.text || "No analysis generated.";
        } catch (sdkError) {
          console.error("Direct Gemini SDK Analysis Error, falling back...", sdkError);
          // Fall through to FreeLLMAPI if the SDK call fails and we want to retry via proxy
        }
      }

      // Fallback to local FreeLLM API proxy if no direct Gemini key or direct call fails
      const apiKey = process.env.FREELLMAPI_KEY || "";
      const mediaUrl = `data:${mimeType};base64,${base64Data}`;

      const response = await fetch("/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: cinematicPrompt
                },
                {
                  type: "image_url",
                  image_url: {
                    url: mediaUrl
                  }
                }
              ]
            }
          ],
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`FreeLLMAPI error (${response.status}): ${errText}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || "No analysis generated.";
    } catch (error) {
      console.error("Analysis Error:", error);
      throw new Error(error instanceof Error ? error.message : "Failed to analyze media");
    }
  }

  async generateSpeech(text: string): Promise<Uint8Array> {
    const response = await this.ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio data returned");
    return this.decodeBase64(base64Audio);
  }

  connectLive(callbacks: any) {
    return this.ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
        },
        systemInstruction: 'You are a helpful visual and audio assistant. Keep responses concise and conversational.',
      },
    });
  }

  // Implementation follows guideline for base64 decoding (raw PCM data handling)
  private decodeBase64(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }
}

export const geminiService = new GeminiService();
