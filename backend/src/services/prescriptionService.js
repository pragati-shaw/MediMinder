import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

// Created on first use, so a missing key shows a clear error instead of crashing startup
let client;
function getClient() {
  if (!client) {
    if (!process.env.GEMINI_API_KEY) {
      const err = new Error("GEMINI_API_KEY is not set in .env");
      err.status = 500;
      throw err;
    }
    client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return client;
}

// Treat a missing value (null) the same as an empty string
const optionalText = z
  .string()
  .nullish()
  .transform((value) => value ?? "");

// Shape of the JSON Gemini must return
const resultSchema = z.object({
  medicines: z.array(
    z.object({
      name: z.string().min(1),
      genericName: optionalText,
      dose: optionalText,
      frequency: optionalText,
      scheduleTimes: z.array(z.string()).nullish().transform((v) => v ?? []),
    })
  ),
  confidence: z.enum(["high", "medium", "low"]),
});

const PROMPT = `You are reading a photo of a medical prescription. Extract only the medicines listed.

Return ONLY a JSON object, with no text before or after it, in this shape:
{"medicines":[{"name":"","genericName":"","dose":"","frequency":"","scheduleTimes":[]}],"confidence":"high"}

Rules:
- Copy names, doses, and frequencies exactly as written. Do not guess, correct spelling, or expand abbreviations.
- Always leave genericName as an empty string. The user enters it from the medicine strip or their pharmacist.
- Leave scheduleTimes as an empty array. The user sets the times later.
- If something is unreadable, use an empty string for it and set confidence to "low".
- If the image is not a prescription, return {"medicines":[],"confidence":"low"}.`;

export async function extractMedicinesFromImage(buffer, mimetype) {
  let response;
  try {
    response = await getClient().models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: [
        { inlineData: { mimeType: mimetype, data: buffer.toString("base64") } },
        { text: PROMPT },
      ],
      config: {
        responseMimeType: "application/json", // asks Gemini to return JSON only
        temperature: 0, // consistent output, less guessing
      },
    });
  } catch (err) {
    // Free-tier limits return a 429 error. Show a friendly message instead of a server error.
    if (err.status === 429 || String(err.message).includes("429")) {
      const limitErr = new Error("Scan limit reached on the free plan. Please try again later.");
      limitErr.status = 429;
      throw limitErr;
    }
    throw err;
  }

  const text = response.text ?? "";

  // Remove code fences if the model adds them anyway
  const cleaned = text.replace(/```json|```/g, "").trim();

  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    const parseErr = new Error("Could not read the prescription. Try a clearer, well-lit photo.");
    parseErr.status = 422;
    throw parseErr;
  }

  // Zod rejects anything with the wrong shape instead of guessing
  return resultSchema.parse(parsed);
}