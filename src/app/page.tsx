"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Image from "next/image";
import { RotateCcw, Download, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  url: z.string().min(1, { message: "Please enter a URL." }).url({ message: "Please enter a valid URL." }),
});

export default function Home() {
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      url: "",
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsLoading(true);
    setQrCodeUrl(null);
    setSubmittedUrl(null);
    
    // Artificial delay for a better loading experience
    await new Promise(resolve => setTimeout(resolve, 500));

    try {
      const encodedUrl = encodeURIComponent(values.url);
      const newQrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodedUrl}&qzone=1`;
      
      // Preload the image to check if it's valid before showing it
      const img = new window.Image();
      img.src = newQrCodeUrl;
      img.onload = () => {
        setQrCodeUrl(newQrCodeUrl);
        setSubmittedUrl(values.url);
        setIsLoading(false);
      };
      img.onerror = () => {
        throw new Error("Failed to load QR code image.");
      };

    } catch (error) {
      console.error("QR Code generation failed:", error);
      setIsLoading(false);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not generate QR code. Please try again.",
      });
    }
  }

  function handleReset() {
    form.reset({ url: "" });
    setQrCodeUrl(null);
    setSubmittedUrl(null);
    setIsLoading(false);
  }

  async function handleDownload() {
    if (!qrCodeUrl || !submittedUrl) return;
    try {
      const response = await fetch(qrCodeUrl);
      if (!response.ok) throw new Error("Network response was not ok.");
      
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      
      const filename = submittedUrl.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      link.download = `qrcode_${filename}.png`;
      
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("Failed to download QR code:", error);
      toast({
        variant: "destructive",
        title: "Download Failed",
        description: "There was a problem downloading the QR code.",
      });
    }
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background p-4 font-body">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-3xl font-headline tracking-tight">QR Genie</CardTitle>
          <CardDescription>Instantly generate a QR code for any URL.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="sr-only">Website URL</FormLabel>
                    <FormControl>
                      <Input placeholder="https://example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Generating..." : "Generate QR Code"}
              </Button>
            </form>
          </Form>
        </CardContent>
        {(isLoading || qrCodeUrl) && (
          <CardFooter className="flex flex-col gap-6 pt-6">
            {isLoading && (
              <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground animate-in fade-in duration-500">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span>Conjuring your QR code...</span>
              </div>
            )}
            {qrCodeUrl && submittedUrl && (
              <div className="w-full flex flex-col items-center gap-4 animate-in fade-in-50 zoom-in-95 duration-500">
                <div id="printable-qr" className="flex flex-col items-center gap-4">
                  <div className="p-4 bg-white rounded-lg shadow-md border">
                    <Image
                      src={qrCodeUrl}
                      alt="Generated QR Code"
                      width={200}
                      height={200}
                      unoptimized
                      priority
                    />
                  </div>
                  <p className="text-sm text-muted-foreground break-all text-center font-code max-w-xs">
                    {submittedUrl}
                  </p>
                </div>
              </div>
            )}
            <div className="flex w-full gap-2 items-center">
              <Button variant="outline" className="w-full" onClick={handleDownload} disabled={!qrCodeUrl || isLoading}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              <Button
                onClick={handleReset}
                variant="ghost"
                className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
                aria-label="Generate a new QR code"
                disabled={isLoading}
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>
    </main>
  );
}
