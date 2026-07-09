export interface AIQuoteResponse {
  price: number;
  volume: string;
  labor: string;
  truck: string;
  difficulty: "Easy" | "Medium" | "Hard";
  disposalFee: string;
  fuelCost: string;
  profitMargin: string;
  confidenceScore: string;
  detectedItems: string[];
  explanation: string;
  lineItems: { name: string, quantity: number, unitPrice: number, total: number }[];
}

export interface AIQuoteRequest {
  customerName: string;
  serviceType: string;
  description: string;
  propertyType: string;
  floorLevel: string;
  elevator: string;
  urgency: string;
  distance: string;
  zipCode: string;
  images: string[]; // base64 strings
}
