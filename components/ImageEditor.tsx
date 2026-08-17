"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  Copy,
  Download,
  ImageIcon,
  Images,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";

type Mode = "edit" | "generate";

interface UploadedImage {
  id: string;
  file: File;
  preview: string;
}

interface Result {
  id: string;
  type: "Edited" | "Generated";
  createdAt: string;
  image: string;
  prompt: string;
}

export default function ImageEditor() {
  const [mode, setMode] = useState<Mode>("generate");
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<Result[]>([]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const uploaded = acceptedFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
    }));

    setImages((current) => [...current, ...uploaded]);

    if (uploaded.length > 0) {
      toast.success(
        uploaded.length === 1
          ? `Uploaded ${uploaded[0].file.name}`
          : `Uploaded ${uploaded.length} images`
      );
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    accept: {
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/webp": [".webp"],
    },
  });

  function removeImage(id: string) {
    setImages((current) => {
      const image = current.find((item) => item.id === id);

      if (image) {
        URL.revokeObjectURL(image.preview);
      }

      return current.filter((item) => item.id !== id);
    });
  }

  function clearResults() {
    setResults([]);
    toast.success("Results cleared");
  }

  async function handleSubmit() {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt first.");
      return;
    }

    if (mode === "edit" && images.length === 0) {
      toast.error("Please upload at least one image.");
      return;
    }

    setLoading(true);
    setProgress(10);

    const interval = window.setInterval(() => {
      setProgress((current) => {
        if (current >= 90) {
          return current;
        }

        return current + 10;
      });
    }, 250);

    try {
      let imageUrl: string;

      if (mode === "generate") {
        const response = await fetch("/api/image-generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            prompt: prompt.trim(),
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Image generation failed.");
        }

        if (!data.image) {
          throw new Error("No image was returned.");
        }

        imageUrl = data.image;
      } else {
        const formData = new FormData();
        formData.append("prompt", prompt.trim());
        images.forEach((image) => {
          formData.append("images", image.file);
        });

        const response = await fetch("/api/image-edit", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Image editing failed.");
        }

        if (!data.image) {
          throw new Error("No edited image was returned.");
        }

        imageUrl = data.image;
      }

      const result: Result = {
        id: crypto.randomUUID(),
        type: mode === "edit" ? "Edited" : "Generated",
        createdAt: new Date().toLocaleTimeString(),
        image: imageUrl,
        prompt: prompt.trim(),
      };

      setProgress(100);
      setResults((current) => [result, ...current]);

      toast.success(
        mode === "edit"
          ? "Image edited successfully!"
          : "Image generated successfully!"
      );
    } catch (error) {
      console.error("AI image error:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      window.clearInterval(interval);

      window.setTimeout(() => {
        setLoading(false);
        setProgress(0);
      }, 300);
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Image URL copied.");
    } catch {
      toast.error("Could not copy image URL.");
    }
  }

  return (
    <main className="min-h-screen bg-white px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight">
            AI Image Editor
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Powered by Google&apos;s AI image models
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* LEFT PANEL */}
          <Card className="self-start">
            <CardContent className="p-5">
              <div className="mb-5 flex items-center gap-2 font-semibold">
                {mode === "edit" ? (
                  <Upload className="size-4" />
                ) : (
                  <Sparkles className="size-4" />
                )}

                <span>
                  {mode === "edit" ? "Edit Images" : "Generate Image"}
                </span>
              </div>

              <Tabs
                value={mode}
                onValueChange={(value) => setMode(value as Mode)}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="edit">
                    <Images className="size-4" />
                    Edit Images
                  </TabsTrigger>

                  <TabsTrigger value="generate">
                    <Sparkles className="size-4" />
                    Generate Image
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="edit" className="mt-6 space-y-5">
                  <div
                    {...getRootProps()}
                    className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition ${
                      isDragActive
                        ? "border-foreground bg-muted"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <input {...getInputProps()} />

                    <Upload className="mx-auto mb-3 size-9" />

                    <p className="font-medium">
                      {isDragActive
                        ? "Drop your images here"
                        : "Upload Images"}
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Drag & drop images here or click to browse
                    </p>

                    <p className="mt-2 text-xs text-muted-foreground">
                      PNG, JPG, JPEG or WebP
                    </p>
                  </div>

                  {images.length > 0 && (
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-sm font-medium">
                          Uploaded Images
                        </p>

                        <Badge variant="secondary">
                          {images.length}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {images.map((image) => (
                          <div
                            key={image.id}
                            className="group relative overflow-hidden rounded-xl border"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={image.preview}
                              alt={image.file.name}
                              className="aspect-square w-full object-cover"
                            />

                            <button
                              type="button"
                              onClick={() => removeImage(image.id)}
                              className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-black/70 text-white"
                              aria-label="Remove image"
                            >
                              <X className="size-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl bg-muted/60 p-4">
                    <div className="flex gap-3">
                      <Wand2 className="mt-0.5 size-5 shrink-0" />

                      <div>
                        <p className="text-sm font-semibold">
                          Google Nano-Banana
                        </p>

                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          Advanced AI model for image editing and style
                          transformations.
                        </p>
                      </div>
                    </div>
                  </div>

                  <PromptArea
                    label="Editing Prompt"
                    value={prompt}
                    onChange={setPrompt}
                    placeholder="Describe how you want to edit the image..."
                    example='Example: "make it look like a painting"'
                  />
                </TabsContent>

                <TabsContent value="generate" className="mt-6 space-y-5">
                  <div className="rounded-xl border-2 border-dashed border-border p-10 text-center">
                    <Sparkles className="mx-auto mb-3 size-10" />

                    <p className="font-semibold">
                      AI Image Generation
                    </p>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Describe what you want to create and AI will generate it
                    </p>
                  </div>

                  <div className="rounded-xl bg-muted/60 p-4">
                    <div className="flex gap-3">
                      <Sparkles className="mt-0.5 size-5 shrink-0" />

                      <div>
                        <p className="text-sm font-semibold">
                          Google Gemini
                        </p>

                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          AI image generation from text descriptions.
                        </p>
                      </div>
                    </div>
                  </div>

                  <PromptArea
                    label="Generation Prompt"
                    value={prompt}
                    onChange={setPrompt}
                    placeholder="Describe the image you want to create..."
                    example='Example: "a tiger fighting a lion in a city, realistic photo 8k"'
                  />
                </TabsContent>
              </Tabs>

              <Button
                type="button"
                size="lg"
                className="mt-5 w-full"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Processing...
                  </>
                ) : mode === "edit" ? (
                  <>
                    <Wand2 />
                    Edit Images
                  </>
                ) : (
                  <>
                    <Sparkles />
                    Generate Image
                  </>
                )}
              </Button>

              {loading && (
                <Progress
                  value={progress}
                  className="mt-4 w-full"
                />
              )}
            </CardContent>
          </Card>

          {/* RIGHT PANEL */}
          <Card className="self-start">
            <CardContent className="p-5">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold">
                  <ImageIcon className="size-4" />

                  <span>Results ({results.length})</span>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={results.length === 0}
                  onClick={clearResults}
                >
                  <Trash2 />
                  Clear
                </Button>
              </div>

              {results.length === 0 ? (
                <div className="flex min-h-[520px] flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center">
                  <ImageIcon className="mb-3 size-10 text-muted-foreground" />

                  <p className="font-medium">No results yet</p>

                  <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                    Generate or edit an image and your results will appear here.
                  </p>
                </div>
              ) : (
                <div className="max-h-[700px] space-y-4 overflow-y-auto pr-1">
                  {results.map((result) => (
                    <ResultCard
                      key={result.id}
                      result={result}
                      onCopy={copyUrl}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

function PromptArea({
  label,
  value,
  onChange,
  placeholder,
  example,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  example: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium">
        {label}
      </label>

      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="min-h-24 resize-none"
      />

      <p className="mt-2 text-xs text-muted-foreground">
        {example}
      </p>
    </div>
  );
}

function ResultCard({
  result,
  onCopy,
}: {
  result: Result;
  onCopy: (url: string) => void;
}) {
  function downloadImage() {
    const anchor = document.createElement("a");
    anchor.href = result.image;
    anchor.download = `ai-image-${result.id}.png`;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.click();
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-background">
      <div className="flex items-center justify-between p-3">
        <Badge variant="secondary">
          {result.type}
        </Badge>

        <span className="text-xs text-muted-foreground">
          {result.createdAt}
        </span>
      </div>

      <div className="px-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={result.image}
          alt={result.prompt}
          className="max-h-[420px] w-full rounded-lg object-cover"
        />
      </div>

      <div className="p-3">
        <p className="mb-1 text-xs font-semibold">
          Prompt:
        </p>

        <div className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          {result.prompt}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={downloadImage}
          >
            <Download />
            Download
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => onCopy(result.image)}
          >
            <Copy />
            Copy URL
          </Button>
        </div>
      </div>
    </div>
  );
}