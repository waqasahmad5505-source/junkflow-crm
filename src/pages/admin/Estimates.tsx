import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppStore } from '../../store/DataContext';
import { Card, CardContent, Button, Input, Badge, Label, Textarea } from '../../components/ui';
import { format, parseISO } from 'date-fns';
import { Search, Plus, Trash, ArrowLeft, CheckCircle2, Edit2, Sparkles } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { EstimateItem, EstimateStatus } from '../../types';
import { AIQuoteModal } from '../../components/AIQuoteModal';
import { AIQuoteResponse } from '../../lib/aiProvider';

export default function Estimates() {
  const { data, addRecord } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);

  // Builder State
  const [leadId, setLeadId] = useState<string | undefined>(undefined);
  const [customerName, setCustomerName] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [customerZip, setCustomerZip] = useState('');
  
  const [items, setItems] = useState<EstimateItem[]>([
    { id: '1', name: '', quantity: 1, unitPrice: 0, total: 0 }
  ]);
  const [taxRate, setTaxRate] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [internalNotes, setInternalNotes] = useState('');
  const [expirationDate, setExpirationDate] = useState(() => new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);

  // View Mode for lead data
  const [isEditingCustomer, setIsEditingCustomer] = useState(true);

  const [aiMetadata, setAiMetadata] = useState<any>(null);

  useEffect(() => {
    if (location.state?.creatingFromLead && location.state?.lead) {
      const lead = location.state.lead;
      setIsCreating(true);
      setLeadId(lead.id);
      setCustomerName(lead.name || '');
      setCustomerPhone(lead.phone || '');
      setCustomerEmail(lead.email || '');
      setCustomerAddress(lead.address || '');
      setCustomerCity(lead.city || '');
      setCustomerZip(lead.zipCode || '');
      
      // Setup default items if lead has service type
      if (lead.serviceType) {
        setItems([{ id: '1', name: lead.serviceType, quantity: 1, unitPrice: 0, total: 0 }]);
      }
      if (lead.notes) {
        setInternalNotes(`Lead Notes: ${lead.notes}`);
      }
      setIsEditingCustomer(false); // Read-only by default
      
      setAiMetadata(null); // Reset AI Metadata
      
      // Clear location state
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const handleUseQuote = (quote: AIQuoteResponse) => {
      setIsAIModalOpen(false);
      
      // Map AI line items
      if (quote.lineItems && quote.lineItems.length > 0) {
         setItems(quote.lineItems.map(item => ({
            id: Math.random().toString(),
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.total
         })));
      } else {
         setItems([{ id: '1', name: 'Junk Removal Service', quantity: 1, unitPrice: quote.price || 0, total: quote.price || 0 }]);
      }
      
      const newNotes = `AI Notes:
Volume: ${quote.volume || '-'}
Labor: ${quote.labor || '-'}
Truck: ${quote.truck || '-'}
Explanation: ${quote.explanation || '-'}

${internalNotes}`.trim();
      setInternalNotes(newNotes);
      
      // save metadata for DB
      setAiMetadata({
         suggestedPrice: quote.price,
         volume: quote.volume,
         laborEstimate: quote.labor,
         confidenceScore: quote.confidenceScore,
         detectedItems: quote.detectedItems,
         priceExplanation: quote.explanation,
         truckRecommendation: quote.truck,
         difficulty: quote.difficulty,
         disposalFee: quote.disposalFee,
         fuelCost: quote.fuelCost,
         profitMargin: quote.profitMargin,
         images: [], // Note: Skip saving base64 images into DB as it might break local JSON file limits, or just keep them short
         timestamp: new Date().toISOString()
      });
  };

  const subtotal = items.reduce((acc, item) => acc + item.total, 0);
  const calculatedDiscount = discount || 0;
  const afterDiscount = Math.max(0, subtotal - calculatedDiscount);
  const tax = afterDiscount * (taxRate / 100);
  const grandTotal = afterDiscount + tax;

  const filteredEstimates = data.estimates.filter(est => 
    (est.estimateNumber && est.estimateNumber.toLowerCase().includes(searchTerm.toLowerCase())) || 
    (est.customerName || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Draft': return 'default';
      case 'Sent': return 'info';
      case 'Approved': return 'success';
      case 'Rejected': return 'danger';
      case 'Expired': return 'warning';
      default: return 'default';
    }
  };

  const handleAddItem = () => {
    setItems([...items, { id: Date.now().toString(), name: '', quantity: 1, unitPrice: 0, total: 0 }]);
  };

  const handleUpdateItem = (id: string, field: keyof EstimateItem, value: string | number) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value };
        if (field === 'quantity' || field === 'unitPrice') {
           updatedItem.total = Number(updatedItem.quantity) * Number(updatedItem.unitPrice);
        }
        return updatedItem;
      }
      return item;
    }));
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleSave = async (status: EstimateStatus) => {
    const newId = `E${Date.now()}`;
    const nextNum = Math.max(1001, data.estimates.length ? parseInt(data.estimates[0].estimateNumber.replace(data.settings.estimatePrefix, '')) + 1 : 1001) || 1001;
    const insertedRecord = await addRecord('estimates', {
      id: newId,
      estimateNumber: `${data.settings.estimatePrefix}${nextNum}`,
      leadId,
      customerId: selectedCustomerId || undefined,
      customerName,
      customerPhone,
      customerEmail,
      customerAddress,
      customerCity,
      customerZip,
      services: items.map(i => i.name),
      items: items,
      subtotal,
      tax,
      discount,
      price: grandTotal,
      notes: internalNotes,
      internalNotes,
      expirationDate: new Date(expirationDate).toISOString(),
      status: status,
      aiMetadata,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    // Reset state
    setCustomerName(''); setCustomerPhone(''); setCustomerEmail(''); setCustomerAddress(''); setCustomerCity(''); setCustomerZip('');
    setLeadId(undefined);
    setInternalNotes('');
    setAiMetadata(null);
    setItems([{ id: '1', name: '', quantity: 1, unitPrice: 0, total: 0 }]);
    setIsCreating(false);

    const navId = insertedRecord?.id || newId;
    console.log("Insert Success");
    console.log("Created Estimate ID", insertedRecord?.id);
    console.log("Navigation ID", navId);
    console.log("Current Route", `/admin/estimates/${navId}`);
    navigate(`/admin/estimates/${navId}`);
  };

  if (isCreating) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto pb-10">
        <div className="flex items-center space-x-4 mb-4">
          <Button variant="ghost" size="icon" onClick={() => {
            if (leadId) {
              navigate(-1);
            } else {
              setIsCreating(false);
            }
          }}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-2xl font-bold">New Estimate Builder</h2>
        </div>

        <Card>
          <CardContent className="p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-neutral-800 pb-2">
              <h3 className="text-lg font-semibold">Customer Information</h3>
              {leadId && !isEditingCustomer && (
                <Button variant="ghost" size="sm" onClick={() => setIsEditingCustomer(true)}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit Details
                </Button>
              )}
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
  <Label>Select Customer</Label>
  <select
    className="flex h-10 w-full rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
    value={selectedCustomerId}
    onChange={e => {
      const cust = data.customers.find(c => c.id === e.target.value);
      setSelectedCustomerId(e.target.value);
      if (cust) {
        setCustomerName(cust.name || '');
        setCustomerPhone(cust.phone || '');
        setCustomerEmail(cust.email || '');
        setCustomerAddress(cust.address || '');
      }
    }}
    disabled={!isEditingCustomer}
  >
    <option value="">-- Select Existing Customer --</option>
    {data.customers.map(c => (
      <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>
    ))}
  </select>
</div>
              <div>
                <Label>Phone</Label>
                <Input value={customerPhone || ''} onChange={e => setCustomerPhone(e.target.value)} disabled={!isEditingCustomer} className={!isEditingCustomer ? "opacity-50" : ""} />
              </div>
              <div>
                <Label>Email</Label>
                <Input type="email" value={customerEmail || ''} onChange={e => setCustomerEmail(e.target.value)} disabled={!isEditingCustomer} className={!isEditingCustomer ? "opacity-50" : ""} />
              </div>
              <div>
                <Label>Address</Label>
                <Input value={customerAddress || ''} onChange={e => setCustomerAddress(e.target.value)} disabled={!isEditingCustomer} className={!isEditingCustomer ? "opacity-50" : ""} />
              </div>
              <div>
                <Label>City</Label>
                <Input value={customerCity || ''} onChange={e => setCustomerCity(e.target.value)} disabled={!isEditingCustomer} className={!isEditingCustomer ? "opacity-50" : ""} />
              </div>
              <div>
                <Label>ZIP Code</Label>
                <Input value={customerZip || ''} onChange={e => setCustomerZip(e.target.value)} disabled={!isEditingCustomer} className={!isEditingCustomer ? "opacity-50" : ""} />
              </div>
            </div>

            <h3 className="text-lg font-semibold border-b border-neutral-800 pb-2 mt-8">Estimate Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                  <Label>Expiration Date</Label>
                  <Input type="date" value={expirationDate} onChange={e => setExpirationDate(e.target.value)} />
               </div>
            </div>

            <h3 className="text-lg font-semibold border-b border-neutral-800 pb-2 mt-8">Line Items</h3>
            <div className="space-y-4">
               {items.map((item) => (
                 <div key={item.id} className="flex flex-col sm:flex-row items-end gap-4 bg-neutral-900/50 p-4 rounded-lg border border-neutral-800">
                    <div className="flex-1 w-full">
                       <Label>Service / Item Name</Label>
                       <Input value={item.name || ''} onChange={e => handleUpdateItem(item.id, 'name', e.target.value)} placeholder="e.g. Garage Cleanout" />
                    </div>
                    <div className="w-full sm:w-24">
                       <Label>Qty</Label>
                       <Input type="number" min="1" value={item.quantity || ''} onChange={e => handleUpdateItem(item.id, 'quantity', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                    </div>
                    <div className="w-full sm:w-32">
                       <Label>Unit Price</Label>
                       <Input type="number" min="0" value={item.unitPrice || ''} onChange={e => handleUpdateItem(item.id, 'unitPrice', e.target.value === '' ? '' : parseFloat(e.target.value))} />
                    </div>
                    <div className="w-full sm:w-32">
                       <Label>Total</Label>
                       <Input value={formatCurrency(item.total || 0)} readOnly className="bg-neutral-900 text-neutral-400" />
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => handleRemoveItem(item.id)} className="text-red-400 hover:text-red-300">
                      <Trash className="h-4 w-4" />
                    </Button>
                 </div>
               ))}
               <Button variant="outline" onClick={handleAddItem} className="w-full border-dashed border-neutral-700 text-neutral-400 border-2 py-6">
                 <Plus className="h-4 w-4 mr-2" /> Add Line Item
               </Button>
            </div>

            <div className="flex flex-col md:flex-row gap-8 pt-6 border-t border-neutral-800">
              <div className="flex-1 space-y-4">
                 <div>
                    <Label>Internal Notes (Not shown to customer)</Label>
                    <Textarea value={internalNotes || ''} onChange={e => setInternalNotes(e.target.value)} placeholder="Add private notes or instructions..." className="h-24" />
                 </div>
              </div>

              <div className="w-full sm:w-80 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-400">Subtotal</span>
                  <span className="text-white">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm items-center">
                  <span className="text-neutral-400">Discount Amount</span>
                  <Input type="number" min="0" className="w-24 h-8 text-right bg-neutral-900" value={discount === 0 ? '' : discount} onChange={e => setDiscount(e.target.value === '' ? 0 : parseFloat(e.target.value))} />
                </div>
                <div className="flex justify-between text-sm items-center">
                  <span className="text-neutral-400">Tax (%)</span>
                  <Input type="number" min="0" className="w-24 h-8 text-right bg-neutral-900" value={taxRate === 0 ? '' : taxRate} onChange={e => setTaxRate(e.target.value === '' ? 0 : parseFloat(e.target.value))} />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-neutral-400">Tax Amount</span>
                  <span className="text-white">{formatCurrency(tax)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold border-t border-neutral-800 pt-3">
                  <span className="text-white">Grand Total</span>
                  <span className="text-green-400">{formatCurrency(grandTotal)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-6 mt-6 border-t border-neutral-800">
               <Button variant="outline" className="mr-auto border-indigo-500 text-indigo-400 hover:bg-indigo-500/10" onClick={() => setIsAIModalOpen(true)}>
                 <Sparkles className="w-4 h-4 mr-2" /> ✨ Generate AI Quote
               </Button>
               <Button variant="outline" onClick={() => {
                 if (leadId) {
                   navigate(-1);
                 } else {
                   setIsCreating(false);
                 }
               }}>Cancel</Button>
               <Button variant="primary" onClick={() => handleSave('Draft')}>
                 <CheckCircle2 className="w-4 h-4 mr-2" /> Create Estimate
               </Button>
            </div>
          </CardContent>
        </Card>

        <AIQuoteModal 
          isOpen={isAIModalOpen} 
          onClose={() => setIsAIModalOpen(false)} 
          initialCustomerName={customerName}
          onUseQuote={handleUseQuote}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
          <Input 
            className="pl-9" 
            placeholder="Search estimates by number or customer..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Button onClick={() => setIsCreating(true)} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Add New Estimate
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-neutral-900/50 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="px-6 py-4 font-medium">Estimate #</th>
                  <th className="px-6 py-4 font-medium">Customer</th>
                  <th className="px-6 py-4 font-medium">Service Type</th>
                  <th className="px-6 py-4 font-medium">Total Amount</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {filteredEstimates.map(est => {
                  return (
                    <tr key={est.id} onClick={() => navigate(`/admin/estimates/${est.id}`)} className="hover:bg-neutral-900/50 transition-colors cursor-pointer">
                      <td className="px-6 py-4 font-medium text-white">{est.estimateNumber}</td>
                      <td className="px-6 py-4">
                        <div className="text-neutral-300">{est.customerName || 'Unknown Customer'}</div>
                        <div className="text-xs text-neutral-500">{est.createdAt ? format(parseISO(est.createdAt), 'MMM d, yyyy') : 'N/A'}</div>
                      </td>
                      <td className="px-6 py-4 text-neutral-400">{est.services?.join(', ') || 'No Services'}</td>
                      <td className="px-6 py-4 font-medium text-green-400">
                        {formatCurrency(est.price)}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={getStatusColor(est.status) as any}>{est.status}</Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/admin/estimates/${est.id}`); }}>View</Button>
                      </td>
                    </tr>
                  )
                })}
                {filteredEstimates.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-neutral-500">
                      No estimates found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
