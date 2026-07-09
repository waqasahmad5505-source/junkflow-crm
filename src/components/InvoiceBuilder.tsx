import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/DataContext';
import { Dialog, Label, Input, Textarea, Button } from './ui';
import { formatCurrency } from '../lib/utils';
import { Trash, Plus, FileText, CheckCircle } from 'lucide-react';
import { InvoiceItem } from '../types';
import { useNavigate } from 'react-router-dom';

export function InvoiceBuilder({ jobId: initialJobId, isOpen, onClose }: { jobId?: string, isOpen: boolean, onClose: () => void }) {
  const { data, addRecord, updateRecord } = useAppStore();
  const navigate = useNavigate();
  
  const [createdInvoiceId, setCreatedInvoiceId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState(initialJobId || '');

  const job = data.jobs.find(j => j.id === selectedJobId);
  const estimate = job?.estimateId ? data.estimates.find(e => e.id === job.estimateId) : null;
  const customer = job?.customerId ? data.customers.find(c => c.id === job.customerId) : null;

  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]); // +7 days
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(0); // Assuming tax in estimate was percentage? or amount? Let's treat taxRate as % for now, wait, the system used tax amount. Let's just use tax amount.
  const [tax, setTax] = useState(0);
  const [internalNotes, setInternalNotes] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<'Draft' | 'Sent' | 'Paid' | 'Partially Paid'>('Draft');
  const [paymentMethod, setPaymentMethod] = useState('');

  // Initial load
  useEffect(() => {
     if (job) {
        if (estimate && estimate.items && estimate.items.length > 0) {
           setItems(estimate.items.map(ei => ({
              id: ei.id,
              description: ei.name,
              quantity: ei.quantity,
              unitPrice: ei.unitPrice,
              amount: ei.total ?? (Number(ei.quantity) * Number(ei.unitPrice))
           })));
        } else if (job.services && job.services.length > 0) {
           setItems(job.services.map((s, i) => ({
              id: i.toString(),
              description: s,
              quantity: 1,
              unitPrice: estimate?.price ? estimate.price / job.services.length : 0,
              amount: estimate?.price ? estimate.price / job.services.length : 0
           })));
        } else {
           setItems([{
              id: '1',
              description: 'Junk Removal Service',
              quantity: 1,
              unitPrice: estimate?.price || 0,
              amount: estimate?.price || 0
           }]);
        }
        setTax(estimate?.tax || 0);
        setDiscount(estimate?.discount || 0);
        setInternalNotes(job.internalNotes || '');
        setCustomerNotes(estimate?.notes || job.notes || '');
     } else {
        setItems([]);
        setTax(0);
        setDiscount(0);
        setInternalNotes('');
        setCustomerNotes('');
     }
  }, [job, estimate]);

  const handleItemChange = (index: number, field: string, value: any) => {
     const newItems = [...items];
     (newItems[index] as any)[field] = value;
     if (field === 'quantity' || field === 'unitPrice') {
        newItems[index].amount = Number(newItems[index].quantity) * Number(newItems[index].unitPrice);
     }
     setItems(newItems);
  };

  const addItem = () => {
     setItems([...items, { id: Date.now().toString(), description: '', quantity: 1, unitPrice: 0, amount: 0 }]);
  };

  const removeItem = (index: number) => {
     setItems(items.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const total = subtotal - discount + tax;

  const handleSave = async () => {
     if(!job) return;
     
     const invoiceId = `I${Date.now()}`;
     const nextNum = Math.max(data.settings.startingInvoiceNumber, data.invoices.length ? parseInt(data.invoices[0].invoiceNumber.replace(data.settings.invoicePrefix, '')) + 1 : data.settings.startingInvoiceNumber) || data.settings.startingInvoiceNumber;
     const newInvoice = {
         id: invoiceId,
         invoiceNumber: `${data.settings.invoicePrefix}${nextNum}`,
         customerId: job.customerId!,
         jobId: job.id,
         estimateId: job.estimateId,
         date: new Date(invoiceDate).toISOString(),
         dueDate: new Date(dueDate).toISOString(),
         items,
         subtotal,
         discount,
         tax,
         total,
         amount: total,
         status: paymentStatus as any,
         paymentMethod,
         internalNotes,
         customerNotes,
         createdAt: new Date().toISOString(),
         updatedAt: new Date().toISOString()
     };
     
   const insertedInvoice = await addRecord('invoices', newInvoice as any);
const actualId = insertedInvoice?.id || invoiceId;

setCreatedInvoiceId(actualId);
setTimeout(() => {
   setCreatedInvoiceId(null);
   onClose();
   navigate(`/admin/invoices/${actualId}`);
}, 1500);
  };

  if (!isOpen) return null;

  if (createdInvoiceId) {
      return (
         <Dialog isOpen={isOpen} onClose={onClose} title="">
            <div className="flex flex-col items-center justify-center py-10 space-y-4">
               <CheckCircle className="w-16 h-16 text-green-500" />
               <h3 className="text-xl font-bold text-white">Invoice Generated</h3>
               <p className="text-neutral-400">The invoice has been created successfully.</p>
            </div>
         </Dialog>
      )
  }

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Invoice Builder">
       <div className="space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar pr-2">
          
          <div className="bg-neutral-900 border border-neutral-800 p-4 rounded-lg flex flex-col space-y-4 md:space-y-0 md:flex-row md:justify-between">
             <div className="w-full md:w-1/2 md:pr-4">
                <Label>Select Job</Label>
                <select
                   className="w-full h-10 rounded-md border border-neutral-700 bg-neutral-950 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                   value={selectedJobId}
                   onChange={e => setSelectedJobId(e.target.value)}
                   disabled={!!initialJobId}
                >
                   <option value="">Select a completed or scheduled job</option>
                   {data.jobs.map(j => (
                      <option key={j.id} value={j.id}>{j.jobNumber} - {j.customerName} ({j.status})</option>
                   ))}
                </select>
             </div>
             {job && (
               <div className="flex w-full md:w-1/2 justify-between border-t border-neutral-800 pt-4 md:border-t-0 md:pt-0 md:border-l md:pl-4">
                 <div>
                    <p className="text-sm text-neutral-500">Customer</p>
                    <p className="text-white font-medium">{customer?.name || job?.customerName || 'Unknown'}</p>
                    <p className="text-sm text-neutral-400">{customer?.address || job?.address}</p>
                 </div>
                 <div className="text-right">
                    <p className="text-sm text-neutral-500">Related Job</p>
                    <p className="text-white font-medium">{job?.jobNumber}</p>
                    {estimate && <p className="text-sm text-neutral-400">Est {estimate.estimateNumber}</p>}
                 </div>
               </div>
             )}
          </div>

          <div className="grid grid-cols-2 gap-4">
             <div>
                <Label>Invoice Date</Label>
                <Input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} />
             </div>
             <div>
                <Label>Due Date</Label>
                <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
             </div>
          </div>

          <div>
             <div className="flex justify-between items-center mb-2">
                <Label>Services / Line Items</Label>
                <Button variant="outline" size="sm" onClick={addItem}><Plus className="w-4 h-4 mr-1" /> Add</Button>
             </div>
             <div className="space-y-2 border border-neutral-800 rounded-lg p-3 bg-neutral-900/50">
                <div className="grid grid-cols-12 gap-2 text-xs font-medium text-neutral-500 mb-1 px-1">
                   <div className="col-span-6">Description</div>
                   <div className="col-span-2">Qty</div>
                   <div className="col-span-2">Price</div>
                   <div className="col-span-2 text-right">Amount</div>
                </div>
                {items.map((item, idx) => (
                   <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-6">
                         <Input value={item.description || ''} onChange={(e) => handleItemChange(idx, 'description', e.target.value)} className="h-8 text-sm" placeholder="Service description" />
                      </div>
                      <div className="col-span-2">
                         <Input type="number" min="1" value={item.quantity || ''} onChange={(e) => handleItemChange(idx, 'quantity', e.target.value === '' ? '' : Number(e.target.value))} className="h-8 text-sm" />
                      </div>
                      <div className="col-span-2">
                         <Input type="number" min="0" step="0.01" value={item.unitPrice || ''} onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value === '' ? '' : Number(e.target.value))} className="h-8 text-sm" />
                      </div>
                      <div className="col-span-2 flex items-center justify-between pl-2">
                         <span className="text-white text-sm font-medium">{formatCurrency(item.amount)}</span>
                         <button onClick={()=>removeItem(idx)} className="text-neutral-500 hover:text-red-500"><Trash className="w-4 h-4" /></button>
                      </div>
                   </div>
                ))}
             </div>
          </div>

          <div className="flex justify-end pt-4">
             <div className="w-64 space-y-3">
                <div className="flex justify-between items-center text-sm">
                   <span className="text-neutral-400">Subtotal</span>
                   <span className="text-white font-medium">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                   <span className="text-neutral-400">Discount Amount</span>
                   <Input type="number" value={discount === 0 ? '' : discount} onChange={e=>setDiscount(e.target.value === '' ? 0 : Number(e.target.value))} className="w-24 h-8 text-right" />
                </div>
                <div className="flex justify-between items-center text-sm">
                   <span className="text-neutral-400">Tax Amount</span>
                   <Input type="number" value={tax === 0 ? '' : tax} onChange={e=>setTax(e.target.value === '' ? 0 : Number(e.target.value))} className="w-24 h-8 text-right" />
                </div>
                <div className="flex justify-between items-center border-t border-neutral-700 pt-3">
                   <span className="text-white font-bold">Total</span>
                   <span className="text-indigo-400 font-bold text-lg">{formatCurrency(total)}</span>
                </div>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-neutral-800">
             <div>
                <Label>Payment Status</Label>
                <select className="w-full bg-neutral-900 border border-neutral-700 text-white rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 mt-1" value={paymentStatus} onChange={e=>setPaymentStatus(e.target.value as any)}>
                   <option value="Draft">Draft</option>
                   <option value="Sent">Sent</option>
                   <option value="Partially Paid">Partially Paid</option>
                   <option value="Paid">Paid</option>
                </select>
             </div>
             {(paymentStatus === 'Paid' || paymentStatus === 'Partially Paid') && (
                <div>
                   <Label>Payment Method</Label>
                   <select className="w-full bg-neutral-900 border border-neutral-700 text-white rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 mt-1" value={paymentMethod} onChange={e=>setPaymentMethod(e.target.value)}>
                      <option value="">Select Method</option>
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Check">Check</option>
                      <option value="Other">Other</option>
                   </select>
                </div>
             )}
          </div>

          <div className="space-y-4 pt-2">
             <div>
                <Label>Instructions / Customer Notes</Label>
                <Textarea value={customerNotes || ''} onChange={e=>setCustomerNotes(e.target.value)} placeholder="Notes visible to customer..." className="h-20" />
             </div>
             <div>
                <Label>Internal Notes</Label>
                <Textarea value={internalNotes || ''} onChange={e=>setInternalNotes(e.target.value)} placeholder="Private notes..." className="h-16" />
             </div>
          </div>

          <div className="flex justify-end gap-3 pt-6">
             <Button variant="outline" onClick={onClose}>Cancel</Button>
             <Button variant="primary" onClick={handleSave} disabled={!job} className="bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50"><FileText className="w-4 h-4 mr-2" /> Generate Invoice</Button>
          </div>
       </div>
    </Dialog>
  );
}
