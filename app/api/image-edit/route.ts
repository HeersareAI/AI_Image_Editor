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

    const formData = await request.formData();
    const prompt = (formData.get("prompt") as string | null)?.trim();

    if (!prompt) {
      return NextResponse.json(
        { error: "Editing prompt is required." },
        { status: 400 }
      );
    }

    const files = formData
      .getAll("images")
      .filter((value): value is File => value instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "At least one image is required." },
        { status: 400 }
      );
    }

    const replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    });

    const output = await replicate.run("google/nano-banana", {
      input: {
        prompt,
        image_input: files,
        output_format: "jpg",
      },
    });

    let imageUrl: string | null = null;

    if (
      output &&
      typeof output === "object" &&
      "url" in output &&
      typeof output.url === "function"
    ) {
      imageUrl = output.url().toString();
    }

    if (!imageUrl && typeof output === "string") {
      imageUrl = output;
    }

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

    if (!imageUrl) {
      console.error("Unexpected Replicate edit output:", output);
      return NextResponse.json(
        { error: "The model did not return an edited image." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      image: imageUrl,
    });
  } catch (error) {
    console.error("IMAGE EDIT ERROR:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Image editing failed.",
      },
      { status: 500 }
    );
  }
}
