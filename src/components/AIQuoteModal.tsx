import React, { useState, useRef } from 'react';
import { Dialog, Card, CardContent, Button, Input, Label, Textarea } from './ui';
import { Sparkles, Upload, Loader2, Info, X, CheckCircle2, AlertCircle, Plus } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import { AIQuoteResponse, AIQuoteRequest } from '../lib/aiProvider';

interface AIQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCustomerName?: string;
  onUseQuote: (quote: AIQuoteResponse) => void;
}

const SERVICE_TYPES = [
  'Furniture Removal', 'Appliance Removal', 'Yard Waste', 'Construction Debris', 
  'Garage Cleanout', 'Estate Cleanout', 'Hot Tub Removal', 'Mattress Removal', 
  'Office Cleanout', 'General Junk Removal'
];

const PROPERTY_TYPES = ['Residential', 'Apartment', 'Commercial', 'Storage Unit', 'Office', 'Construction Site'];
const FLOOR_LEVELS = ['Ground Floor', '2nd Floor', '3rd Floor', '4th+'];
const URGENCIES = ['Today', 'Tomorrow', 'This Week', 'Flexible'];

export function AIQuoteModal({ isOpen, onClose, initialCustomerName, onUseQuote }: AIQuoteModalProps) {
  const [step, setStep] = useState<'form' | 'loading' | 'result'>('form');
  const [formData, setFormData] = useState<AIQuoteRequest>({
    customerName: initialCustomerName || '',
    serviceType: SERVICE_TYPES[0],
    description: '',
    propertyType: PROPERTY_TYPES[0],
    floorLevel: FLOOR_LEVELS[0],
    elevator: 'No',
    urgency: URGENCIES[0],
    distance: '',
    zipCode: '',
    images: [] // base64 strings
  });

  const [loadingText, setLoadingText] = useState('Analyzing items...');
  const [result, setResult] = useState<AIQuoteResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files).slice(0, 5 - formData.images.length);
      newFiles.forEach((file: any) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFormData(prev => ({
            ...prev,
            images: [...prev.images, reader.result as string].slice(0, 5)
          }));
        };
        reader.readAsDataURL(file as Blob);
      });
    }
  };

  const removeImage = (idx: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx)
    }));
  };

  const handleAnalyze = async () => {
    setStep('loading');
    setError(null);
    let texts = [
      'Analyzing items...',
      'Estimating volume...',
      'Calculating labor...',
      'Estimating disposal fees...',
      'Creating professional quote...'
    ];
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % texts.length;
      setLoadingText(texts[i]);
    }, 1500);

    try {
      const res = await fetch('/api/ai/quote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });
      clearInterval(interval);
      if (!res.ok) {
        throw new Error(await res.text() || 'Failed to analyze quote.');
      }
      const data = await res.json();
      setResult(data);
      setStep('result');
    } catch (err: any) {
      clearInterval(interval);
      setError(err.message || 'An error occurred.');
      setStep('form');
    }
  };

  if (!isOpen) return null;

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={step === 'form' ? "✨ AI Quote Generator" : (step === 'loading' ? "AI Analysis in Progress..." : "AI Generated Quote")}>
      <div className="p-2 custom-scrollbar overflow-y-auto max-h-[85vh]">
        {step === 'form' && (
          <div className="space-y-6">
            {error && (
               <div className="p-3 bg-red-900/20 text-red-400 rounded-lg flex items-center border border-red-900/50">
                  <AlertCircle className="w-5 h-5 mr-3 shrink-0" /> {error}
               </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                 <Label>Customer Name</Label>
                 <Input value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value})} />
              </div>
              <div>
                 <Label>Service Type</Label>
                 <select 
                    className="w-full bg-neutral-900 border border-neutral-800 text-white rounded-md p-2 text-sm mt-1 focus:ring-2 focus:ring-primary-500 outline-none"
                    value={formData.serviceType}
                    onChange={e => setFormData({...formData, serviceType: e.target.value})}
                 >
                    {SERVICE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                 </select>
              </div>
            </div>

            <div>
               <Label>Description</Label>
               <Textarea 
                 placeholder="e.g. 2 sofas, 1 refrigerator, 15 boxes, old mattress..."
                 value={formData.description}
                 onChange={e => setFormData({...formData, description: e.target.value})}
                 className="min-h-[100px]"
               />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
               <div>
                 <Label>Customer Property</Label>
                 <select 
                    className="w-full bg-neutral-900 border border-neutral-800 text-white rounded-md p-2 text-sm mt-1 focus:ring-2 focus:ring-primary-500 outline-none"
                    value={formData.propertyType}
                    onChange={e => setFormData({...formData, propertyType: e.target.value})}
                 >
                    {PROPERTY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                 </select>
               </div>
               <div>
                 <Label>Floor Level</Label>
                 <select 
                    className="w-full bg-neutral-900 border border-neutral-800 text-white rounded-md p-2 text-sm mt-1 focus:ring-2 focus:ring-primary-500 outline-none"
                    value={formData.floorLevel}
                    onChange={e => setFormData({...formData, floorLevel: e.target.value})}
                 >
                    {FLOOR_LEVELS.map(t => <option key={t} value={t}>{t}</option>)}
                 </select>
               </div>
               <div>
                 <Label>Elevator Available</Label>
                 <select 
                    className="w-full bg-neutral-900 border border-neutral-800 text-white rounded-md p-2 text-sm mt-1 focus:ring-2 focus:ring-primary-500 outline-none"
                    value={formData.elevator}
                    onChange={e => setFormData({...formData, elevator: e.target.value})}
                 >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                 </select>
               </div>
               <div>
                 <Label>Urgency</Label>
                 <select 
                    className="w-full bg-neutral-900 border border-neutral-800 text-white rounded-md p-2 text-sm mt-1 focus:ring-2 focus:ring-primary-500 outline-none"
                    value={formData.urgency}
                    onChange={e => setFormData({...formData, urgency: e.target.value})}
                 >
                    {URGENCIES.map(t => <option key={t} value={t}>{t}</option>)}
                 </select>
               </div>
               <div>
                 <Label>Travel Distance (Miles)</Label>
                 <Input type="number" value={formData.distance} onChange={e => setFormData({...formData, distance: e.target.value})} />
               </div>
               <div>
                 <Label>ZIP Code</Label>
                 <Input value={formData.zipCode} onChange={e => setFormData({...formData, zipCode: e.target.value})} />
               </div>
            </div>

            <div className="bg-neutral-900/50 border border-neutral-800 rounded-lg p-5 mt-4">
               <h4 className="text-white font-medium mb-3 flex items-center"><Upload className="w-4 h-4 mr-2" /> PHOTO ESTIMATE (1-5 photos)</h4>
               <input 
                  type="file" 
                  accept="image/png, image/jpeg, image/webp"
                  className="hidden"
                  ref={fileInputRef}
                  multiple
                  onChange={handleFileChange}
               />
               
               {formData.images.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                     {formData.images.map((img, i) => (
                        <div key={i} className="relative aspect-square rounded-md overflow-hidden border border-neutral-700 group">
                           <img src={img} className="w-full h-full object-cover" alt="Preview" />
                           <button 
                             onClick={() => removeImage(i)}
                             className="absolute top-1 right-1 bg-black/60 hover:bg-black p-1 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                           >
                             <X className="w-3 h-3" />
                           </button>
                        </div>
                     ))}
                     {formData.images.length < 5 && (
                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          className="aspect-square border border-dashed border-neutral-600 rounded-md flex flex-col items-center justify-center text-neutral-400 hover:text-white hover:border-neutral-400 hover:bg-neutral-800/50 transition-colors"
                        >
                           <Plus className="w-6 h-6 mb-1" />
                           <span className="text-xs">Add More</span>
                        </button>
                     )}
                  </div>
               ) : (
                  <div 
                     onClick={() => fileInputRef.current?.click()}
                     className="border-2 border-dashed border-neutral-700 hover:border-primary-500/50 hover:bg-neutral-800/30 rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer transition-colors"
                  >
                     <Upload className="w-8 h-8 text-neutral-500 mb-3" />
                     <p className="text-sm text-neutral-300 font-medium">Click to upload photos</p>
                     <p className="text-xs text-neutral-500 mt-1">Accepts jpg, png, webp</p>
                  </div>
               )}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-neutral-800 mt-6">
               <Button variant="outline" onClick={onClose}>Cancel</Button>
               <Button variant="primary" className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 border-none" onClick={handleAnalyze}>
                 <Sparkles className="w-4 h-4 mr-2" /> Analyze with AI
               </Button>
            </div>
          </div>
        )}

        {step === 'loading' && (
          <div className="flex flex-col items-center justify-center py-20 px-4">
             <div className="relative">
                <div className="absolute inset-0 bg-indigo-500/20 blur-xl rounded-full" />
                <Loader2 className="w-16 h-16 text-indigo-400 animate-spin relative" />
             </div>
             <p className="mt-8 text-lg font-medium text-white tracking-wide animate-pulse">{loadingText}</p>
          </div>
        )}

        {step === 'result' && result && (
           <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 
                 <div className="lg:col-span-2 space-y-6">
                    <div className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-xl p-6">
                       <div className="flex justify-between items-start mb-6">
                          <div>
                             <h3 className="text-sm font-semibold text-indigo-300 uppercase tracking-wider mb-1">AI Recommended Price</h3>
                             <div className="text-4xl font-bold text-white">{formatCurrency(result.price || 0)}</div>
                          </div>
                          <div className="bg-indigo-500/20 text-indigo-300 px-3 py-1.5 rounded-full text-xs font-bold border border-indigo-500/30 flex items-center">
                             <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                             {result.confidenceScore || '95%'} Match
                          </div>
                       </div>
                       
                       <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <div className="bg-neutral-900/50 p-3 rounded-lg border border-neutral-700/50">
                             <div className="text-xs text-neutral-400 mb-1">Volume</div>
                             <div className="font-semibold text-white">{result.volume || '-'}</div>
                          </div>
                          <div className="bg-neutral-900/50 p-3 rounded-lg border border-neutral-700/50">
                             <div className="text-xs text-neutral-400 mb-1">Labor</div>
                             <div className="font-semibold text-white">{result.labor || '-'}</div>
                          </div>
                          <div className="bg-neutral-900/50 p-3 rounded-lg border border-neutral-700/50">
                             <div className="text-xs text-neutral-400 mb-1">Truck</div>
                             <div className="font-semibold text-white">{result.truck || '-'}</div>
                          </div>
                          <div className="bg-neutral-900/50 p-3 rounded-lg border border-neutral-700/50">
                             <div className="text-xs text-neutral-400 mb-1">Difficulty</div>
                             <div className="font-semibold text-white">{result.difficulty || '-'}</div>
                          </div>
                       </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                       <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
                          <div className="text-xs text-neutral-400 mb-1">Disposal Fee</div>
                          <div className="text-lg font-semibold text-orange-400">{result.disposalFee || '-'}</div>
                       </div>
                       <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
                          <div className="text-xs text-neutral-400 mb-1">Fuel Cost</div>
                          <div className="text-lg font-semibold text-yellow-400">{result.fuelCost || '-'}</div>
                       </div>
                       <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-4">
                          <div className="text-xs text-neutral-400 mb-1">Profit Margin</div>
                          <div className="text-lg font-semibold text-emerald-400">{result.profitMargin || '-'}</div>
                       </div>
                    </div>

                    <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5">
                       <h4 className="text-white font-medium mb-3 flex items-center text-sm"><Info className="w-4 h-4 mr-2 text-indigo-400" /> PRICE EXPLANATION</h4>
                       <p className="text-neutral-300 text-sm leading-relaxed whitespace-pre-wrap">{result.explanation || 'No explanation provided.'}</p>
                    </div>

                 </div>

                 <div className="space-y-6">
                    {result.detectedItems && result.detectedItems.length > 0 && (
                       <div className="bg-neutral-900 border border-neutral-800 rounded-lg p-5">
                          <h4 className="text-white font-medium mb-3 flex items-center text-sm"><CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400" /> DETECTED ITEMS</h4>
                          <ul className="space-y-2">
                             {result.detectedItems.map((item, idx) => (
                                <li key={idx} className="flex items-start text-sm text-neutral-300">
                                   <span className="text-emerald-500 mr-2">✔</span> {item}
                                </li>
                             ))}
                          </ul>
                       </div>
                    )}
                 </div>

              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-6 border-t border-neutral-800 mt-6 bg-neutral-950 sticky bottom-0 pb-2">
                 <Button variant="outline" onClick={onClose}>Cancel</Button>
                 <Button variant="outline" onClick={() => setStep('form')}>Edit Manually</Button>
                 <Button variant="outline" className="border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/10" onClick={handleAnalyze}>Regenerate</Button>
                 <Button variant="primary" className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 border-none px-6" onClick={() => onUseQuote(result)}>
                   Use AI Quote
                 </Button>
              </div>
           </div>
        )}
      </div>
    </Dialog>
  );
}
