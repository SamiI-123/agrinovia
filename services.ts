/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

/**
 * Fetches weather data for a given location (mock implementation).
 * @param location The city or zip code.
 * @returns A string with weather information or an error message.
 */
export async function getWeatherData(location: string): Promise<string> {
    if (!location) {
        return "No location provided. Weather data not available.";
    }
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 500)); 
    return `Current weather in ${location}: 75°F (24°C), Sunny, Humidity: 60%, Wind: 5 mph.`;
}

/**
 * Handles the download of an image from a URL.
 * @param imageUrl The URL of the image to download.
 * @param filename The desired filename for the downloaded image.
 * @param onError Callback function to handle errors.
 */
export async function handleImageDownload(imageUrl: string, filename: string, onError: (message: string) => void) {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error('Network response was not ok.');
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    a.remove();
  } catch (error) {
    console.error('Download failed:', error);
    onError('Failed to download image. Please try again.');
  }
}

/**
 * Generates content from the Gemini model.
 * @param ai The GoogleGenAI instance.
 * @param mediaBase64 The base64 encoded media string.
 * @param mimeType The MIME type of the media.
 * @param prompt The text prompt for the model.
 * @returns The GenerateContentResponse from the API.
 */
export async function getAnalysisFromGemini(
    ai: GoogleGenAI, 
    mediaBase64: string, 
    mimeType: string,
    prompt: string
): Promise<GenerateContentResponse> {
    const mediaPart = {
      inlineData: {
        data: mediaBase64,
        mimeType: mimeType,
      },
    };
    const textPart = { text: prompt };

    return await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [mediaPart, textPart] },
    });
}