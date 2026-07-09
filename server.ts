import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;
  
  // Need higher limit since state can grow
  app.use(express.json({ limit: "50mb" }));

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.post("/api/ai/quote", async (req, res) => {
    try {
      const { customerName, serviceType, description, propertyType, floorLevel, elevator, urgency, distance, zipCode, images } = req.body;
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not configured.");
      }

      const ai = new GoogleGenAI({ apiKey });

      const systemInstruction = `You are an expert Junk Removal estimator.
Analyze the user request and provide a JSON response summarizing the job estimate.
The JSON must align exactly with the following schema:
{
  "price": number, // total recommended price
  "volume": string, // e.g. "12 Cubic Yards", "1/2 Truck"
  "labor": string, // e.g. "2 Hours"
  "truck": string, // e.g. "Small Truck", "Pickup", "Large Truck"
  "difficulty": "Easy" | "Medium" | "Hard",
  "disposalFee": string, // e.g. "$45"
  "fuelCost": string, // e.g. "$15"
  "profitMargin": string, // e.g. "45%"
  "confidenceScore": string, // e.g. "96%"
  "detectedItems": string[], // array of identified items
  "explanation": string, // explanation of 'Why this price?'
  "lineItems": [{ "name": string, "quantity": number, "unitPrice": number, "total": number }]
}`;
      
      let promptText = `
Customer Name: ${customerName}
Service Type: ${serviceType}
Description: ${description}
Property Type: ${propertyType}
Floor Level: ${floorLevel}
Elevator: ${elevator}
Urgency: ${urgency}
Distance: ${distance} miles
ZIP: ${zipCode}
`;

      const contents = [];
      contents.push(promptText);

      if (images && images.length > 0) {
        for (const imgBase64 of images) {
          // imgBase64 might be full data url: "data:image/jpeg;base64,..."
          const match = imgBase64.match(/^data:(image\/[a-z]+);base64,(.+)$/);
          if (match) {
             contents.push({
                inlineData: {
                   mimeType: match[1],
                   data: match[2]
                }
             });
          }
        }
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          systemInstruction,
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "{}";
      res.json(JSON.parse(text));
    } catch (err: any) {
      console.error("AI Quote Error:", err);
      res.status(500).json({ error: err.message || "Failed to generate AI quote." });
    }
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
