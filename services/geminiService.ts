
import { GoogleGenAI } from "@google/genai";
import { Job, Model } from '../types';

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. Using a placeholder. Please set your API key for the app to function.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "YOUR_API_KEY_HERE" });

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // remove 'data:image/jpeg;base64,' part
      resolve(result.split(',')[1]);
    };
    reader.onerror = (error) => reject(error);
  });

const pollOperation = async (operation: any, onProgress: (message: string) => void): Promise<any> => {
  let currentOperation = operation;
  while (!currentOperation.done) {
    onProgress('Polling for video status...');
    await new Promise(resolve => setTimeout(resolve, 10000)); // Poll every 10 seconds
    try {
       currentOperation = await ai.operations.getVideosOperation({ operation: currentOperation });
    } catch (error) {
        console.error("Polling failed:", error);
        throw new Error("Failed to get video operation status.");
    }
  }
  return currentOperation;
};


export const generateVideo = async (job: Job, onProgress: (message: string) => void): Promise<string> => {
  try {
    onProgress('Preparing video generation request...');
    const generateParams: any = {
      model: job.model,
      prompt: job.prompt,
      config: {
        numberOfVideos: job.outputCount,
        // Aspect ratio is not yet supported in the public API for video,
        // but including it for future compatibility.
        // It's a known parameter for image generation.
      }
    };
    
    if (job.inputType === 'image' && job.imageFile && job.imageBase64) {
      generateParams.image = {
        imageBytes: job.imageBase64,
        mimeType: job.imageFile.type,
      };
    }
    
    onProgress('Sending request to Gemini API...');
    let operation = await ai.models.generateVideos(generateParams);

    onProgress('Operation received, starting to poll...');
    const completedOperation = await pollOperation(operation, onProgress);

    if (completedOperation.error) {
        throw new Error(completedOperation.error.message || 'Video generation failed in operation.');
    }
    
    const downloadLink = completedOperation.response?.generatedVideos?.[0]?.video?.uri;

    if (!downloadLink) {
      throw new Error('No video URI found in the response.');
    }
    
    onProgress('Fetching generated video...');
    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY || "YOUR_API_KEY_HERE"}`);
    if (!response.ok) {
        throw new Error(`Failed to download video: ${response.statusText}`);
    }

    const videoBlob = await response.blob();
    onProgress('Video downloaded successfully.');
    return URL.createObjectURL(videoBlob);

  } catch (error) {
    console.error('Video generation error:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    onProgress(`Error: ${errorMessage}`);
    throw new Error(errorMessage);
  }
};
