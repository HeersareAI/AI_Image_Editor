import { NextResponse } from "next/server";
import Replicate from "replicate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    if (!process.env.REPLICATE_API_TOKEN) {
      return NextResponse.json(
        { error: "REPLICATE_API_TOKEN is not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const prompt = body?.prompt?.trim();

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required." },
        { status: 400 }
      );
    }

    console.log("Generating image for:", prompt);

    const replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    });

    const output = await replicate.run("google/nano-banana", {
      input: {
        prompt,
      },
    });

    console.log("Replicate output:", output);

    let imageUrl: string | null = null;

    // Case 1: Replicate returns an array
    if (Array.isArray(output) && output.length > 0) {
      const first = output[0];
      if (
        first &&
        typeof first === "object" &&
        "url" in first &&
        typeof first.url === "function"
      ) {
        imageUrl = first.url().toString();
      } else if (typeof first === "string") {
        imageUrl = first;
      }
    }

    // Case 2: Replicate returns one FileOutput object
    if (
      !imageUrl &&
      output &&
      typeof output === "object" &&
      "url" in output &&
      typeof output.url === "function"
    ) {
      imageUrl = output.url().toString();
    }

    // Case 3: Replicate returns a URL directly
    if (!imageUrl && typeof output === "string") {
      imageUrl = output;
    }

    if (!imageUrl) {
      console.error("Unknown Replicate output:", output);
      return NextResponse.json(
        { error: "Replicate completed, but no image URL was returned." },
        { status: 500 }
      );
    }

    console.log("Generated image URL:", imageUrl);

    return NextResponse.json({
      image: imageUrl,
    });
  } catch (error) {
    console.error("IMAGE GENERATION ERROR:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Unknown image generation error.";
    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}
