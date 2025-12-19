import { GoogleGenAI } from "@google/genai";
import { AspectRatio } from "../types";

// Helper to get AI instance. Crucial: Create new instance to pick up potentially updated process.env.API_KEY
const getAIClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found. Please select a key.");
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * Generates a descriptive prompt from an image using Gemini Flash.
 * This corresponds to "Step 1: Create an image prompt from the uploaded picture".
 */
export const generateImageDescription = async (base64Data: string, mimeType: string): Promise<string> => {
  const ai = getAIClient();
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        {
          text: "Analyze this image and provide a detailed, vivid prompt that describes the visual elements, style, lighting, and composition. This description will be used to recreate or animate the image.",
        },
      ],
    },
  });

  return response.text || "이미지 설명을 생성할 수 없습니다.";
};

/**
 * Generates a video using Veo based on an image and a text prompt.
 */
export const generateVeoVideo = async (
  imageBase64: string,
  imageMimeType: string,
  prompt: string,
  aspectRatio: AspectRatio
): Promise<string> => {
  const ai = getAIClient();

  // Veo fast generate preview
  const model = 'veo-3.1-fast-generate-preview';

  try {
    let operation = await ai.models.generateVideos({
      model: model,
      prompt: prompt,
      image: {
        imageBytes: imageBase64,
        mimeType: imageMimeType,
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p', // Only 720p or 1080p
        aspectRatio: aspectRatio,
      },
    });

    // Polling loop
    while (!operation.done) {
      // Wait 5 seconds between polls
      await new Promise((resolve) => setTimeout(resolve, 5000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    if (operation.error) {
        throw new Error(`Video generation failed: ${operation.error.message}`);
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;

    if (!videoUri) {
      throw new Error("No video URI returned.");
    }

    // Return the download link. The frontend will need to fetch this with the API Key appended.
    return videoUri;

  } catch (error: any) {
    console.error("Veo Error:", error);
    // Handle specific API errors if needed
    throw error;
  }
};

export const fetchVideoBlob = async (videoUri: string): Promise<string> => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key missing during download");

    const response = await fetch(`${videoUri}&key=${apiKey}`);
    if (!response.ok) {
        throw new Error(`Failed to download video: ${response.statusText}`);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
}