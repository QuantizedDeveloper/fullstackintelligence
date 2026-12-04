
import { CreateMLCEngine } from "@mlc-ai/web-llm";

export const MODEL_ID =
  "Qwen2.5-0.5B-Instruct-q4f16_1-MLC";

let enginePromise = null;

export async function getAIEngine(onProgress) {
  if (typeof window === "undefined") {
    throw new Error("AI model can only run in the browser.");
  }

  if (!navigator.gpu) {
    throw new Error(
      "WebGPU is not supported by this browser or device."
    );
  }

  if (!enginePromise) {
    console.log("Initializing model:", MODEL_ID);

    enginePromise = CreateMLCEngine(MODEL_ID, {
      initProgressCallback: (report) => {
        if (typeof onProgress === "function") {
          onProgress(report);
        }
      },
    });
  }

  try {
    return await enginePromise;
  } catch (error) {
    enginePromise = null;
    throw error;
  }
}